/*
 * triage_scorer.cpp — native/WASM mirror of the offline triage scoring engine
 * in src/triage.ts (offlineAnalyze + normProblemText).
 *
 * Keyword table is generated from kb.json (scripts/validate_kb.py) so the
 * native and browser engines stay in sync.
 *
 * Native build:  g++ -O2 -std=c++17 -o cpp/build/triage_scorer cpp/triage_scorer.cpp
 * WASM build:    emcc -O3 -std=c++17 -s MODULARIZE=1 -s EXPORTED_FUNCTIONS=_triage_score,_triage_top -o dist/triage_scorer.js cpp/triage_scorer.cpp
 *
 * Native usage:  triage_scorer "problem text" [platform]
 */

#include <algorithm>
#include <cctype>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <string>
#include <vector>

struct KbCategory {
    const char* id;
    const char* platform;
    const char* keywords;  // '|' separated, ordered as in the JS match[] array
};

static const KbCategory KB[] = {
    { "vpn", "vpn", "vpn|error 809|tunnel|forticlient|globalprotect|anyconnect|cannot connect remotely|remote access failed|vpn will not connect|remote access|work from home|cisco|ssl vpn|timeout|809|619|720|789|split tunnel|cisco" },
    { "mfa", "identity", "mfa|2fa|two factor|2-step|verification code|authenticator|locked out|account lockout|otp|authenticator app|new phone|lost my phone|code not arriving|verification failed|approval prompt|otp code|lockout|entra|sso|token|credential|login" },
    { "password", "identity", "password|forgot my password|reset password|expired password|cannot login|sign in failed|forgot password|incorrect password|account locked|login failed|wrong password|lockout|entra|sso|token|credential|login" },
    { "slow", "windows", "slow|running slow|lag|performance|frozen|hang|not responding|crawling|very slow|takes forever|laggy|frozen|stuck|hang|running slow|frozen|100 cpu|disk|boot|startup|windows update|restart" },
    { "bsod", "windows", "bsod|blue screen|stop code|unexpected reboot|kernel power|blue screen of death|restarts by itself|randomly restarts|critical process died|whea|page fault|reboot loop|shut down unexpectedly|crash|restart" },
    { "network", "vpn", "no internet|wifi|wifi|network down|cannot browse|dns|limited connectivity|ethernet|websites will not open|internet not working|cannot connect to wifi|wifi keeps disconnect|wifi drops|slow internet|dns error|no network|no connection|router|modem|ip address|dhcp|ipconfig|packet loss|169.254|lan|ping|slow network" },
    { "printer", "hardware", "printer|print|printing|spooler|offline printer|print queue|wont print|cannot print|not printing|print job stuck|jam|toner|scanner|paper jam|dock|docking|monitor|second screen|dual screen|usb|queue" },
    { "outlook", "m365", "outlook|email not syncing|cannot send email|mailbox|teams|exchange|disconnected|owa|email down|cannot receive email|not sending|inbox not updating|teams not working|teams meeting|teams audio|mailbox full|search not working|ost|pst|not syncing|autodiscover|shared mailbox|bounce|calendar|email" },
    { "crash", "windows", "application crash|app crash|software crash|stops working|closes unexpectedly|faulting module|closes by itself|force close|stopped working|application error|when i open" },
    { "mac", "windows", "mac|macos|macbook|finder|keychain|cannot connect on mac|imac|safari|apple" },
    { "gws", "m365", "gmail|google workspace|google admin|drive sharing|google meet|google calendar|gsuite|google drive|shared drive|calendar not syncing|google account" },
    { "hw", "hardware", "hardware|laptop|battery|overheating|fan noise|disk failure|clicking noise|no display|screen flicker|ram|wont turn on|no power|fan loud|battery not charging|no signal|keyboard not working|mouse not working|usb not working|hard drive|wont start|not charging|charger|fan|keyboard|trackpad|black screen|ssd" },
    { "teams", "m365", "teams|zoom|mic|microphone|camera|webcam|audio|headset|speaker|screen share|call drop|no sound|video call|meeting audio" },
    { "mobile", "mobile", "phone|mobile|iphone|ios|android|intune|company portal|mdm|latest update|ota|firmware|apn|tablet" },
    { "software", "windows", "install|software|app|license|activation|office|excel|word|chrome|edge|cache|cookies|403|404" },
    { "files", "m365", "onedrive|sharepoint|mapped drive|network drive|folder|access denied|permission|sync pending|file locked|shared drive" },
    { "security", "security", "bitlocker|recovery key|encryption|phishing|suspicious|virus|malware|defender|blocked|ransomware" },
};

static std::string replaceAll(std::string s, const std::string& from, const std::string& to) {
    size_t pos = 0;
    while ((pos = s.find(from, pos)) != std::string::npos) {
        s.replace(pos, from.size(), to);
        pos += to.size();
    }
    return s;
}

/* Mirrors normProblemText in src/triage.ts. */
static std::string normProblemText(const std::string& raw) {
    std::string s = " " + raw;
    for (auto& ch : s) ch = static_cast<char>(std::tolower(static_cast<unsigned char>(ch)));
    s = replaceAll(s, "\u2019", "'");
    s = replaceAll(s, "\u2018", "'");
    s = replaceAll(s, "'", "");
    s = replaceAll(s, "wi-fi", "wifi");
    s = replaceAll(s, "wi fi", "wifi");
    s = replaceAll(s, "cannot", "cannot");
    s = replaceAll(s, "can't", "cannot");
    s = replaceAll(s, "cant ", "cannot ");
    s = replaceAll(s, "can not", "cannot");
    s = replaceAll(s, "wont", "will not");
    s = replaceAll(s, "will not", "will not");
    s = replaceAll(s, "doesn't", "does not");
    s = replaceAll(s, "doesnt", "does not");
    s = replaceAll(s, "isn't", "is not");
    s = replaceAll(s, "isnt", "is not");
    s = replaceAll(s, "log-in", "login");
    s = replaceAll(s, "log in", "login");
    s = replaceAll(s, "logon", "login");
    s = replaceAll(s, "log-on", "login");
    s = replaceAll(s, "sign-in", "login");
    s = replaceAll(s, "sign in", "login");
    s = replaceAll(s, "signin", "login");
    s = replaceAll(s, "e-mail", "email");
    s = replaceAll(s, "froze", "frozen");
    s = replaceAll(s, "freezing", "frozen");
    s = replaceAll(s, "freezes", "frozen");
    s = replaceAll(s, "hanging", "hang");
    s = replaceAll(s, "hangs", "hang");
    s = replaceAll(s, "crashing", "crash");
    s = replaceAll(s, "crashes", "crash");
    s = replaceAll(s, "crashed", "crash");
    s = replaceAll(s, "restarts", "restart");
    s = replaceAll(s, "restarting", "restart");
    s = replaceAll(s, "restarted", "restart");
    s = replaceAll(s, "shutting down", "shut down");
    s = replaceAll(s, "disconnects", "disconnect");
    s = replaceAll(s, "disconnected", "disconnect");
    s = replaceAll(s, "disconnecting", "disconnect");
    s = replaceAll(s, "slowly", "slow");
    for (auto& ch : s) {
        unsigned char u = static_cast<unsigned char>(ch);
        if (!(std::isdigit(u) || std::islower(u) || ch == '.' || ch == ' ')) ch = ' ';
    }
    std::string out;
    bool prevSpace = false;
    for (char ch : s) {
        if (ch == ' ') {
            if (!prevSpace) out += ' ';
            prevSpace = true;
        } else {
            out += ch;
            prevSpace = false;
        }
    }
    out += ' ';
    return out;
}

static bool keywordHits(const std::string& norm, const std::string& kw) {
    if (kw.empty()) return false;
    size_t pos = 0;
    while ((pos = norm.find(kw, pos)) != std::string::npos) {
        bool leftOk = (pos == 0) || !(std::isalnum(static_cast<unsigned char>(norm[pos - 1])) || norm[pos - 1] == '.');
        size_t end = pos + kw.size();
        bool rightOk = (end >= norm.size()) || !(std::isalnum(static_cast<unsigned char>(norm[end])) || norm[end] == '.');
        if (leftOk && rightOk) return true;
        pos = end;
    }
    return false;
}

struct ScoredHit {
    std::string id;
    std::string platform;
    double score;
    std::string hits;
};

/* Mirrors offlineAnalyze scoring in src/triage.ts. */
static std::vector<ScoredHit> scoreAll(const std::string& problem, const std::string& platform) {
    std::string t = normProblemText(problem);
    std::vector<ScoredHit> scored;
    for (const auto& cat : KB) {
        double score = 0;
        std::string hits;
        int kidx = 0;
        size_t start = 0;
        std::string kws = cat.keywords;
        while (start <= kws.size()) {
            size_t bar = kws.find('|', start);
            std::string kw = kws.substr(start, bar == std::string::npos ? std::string::npos : bar - start);
            if (keywordHits(t, kw)) {
                int words = 1;
                for (char ch : kw) if (ch == ' ') words++;
                score += words >= 2 ? 2 + words : 1;
                if (kidx < 3) score += 0.8;
                if (!hits.empty()) hits += ", ";
                hits += kw;
            }
            kidx++;
            if (bar == std::string::npos) break;
            start = bar + 1;
        }
        if (!hits.empty() && !platform.empty() && platform != "auto" && platform == cat.platform) score += 0.5;
        if (score > 0) scored.push_back({ cat.id, cat.platform, score, hits });
    }
    std::sort(scored.begin(), scored.end(), [](const ScoredHit& a, const ScoredHit& b) { return a.score > b.score; });
    return scored;
}

extern "C" {

/* Best matching category id + score. Returns 1 on hit, 0 on no match. */
int triage_score(const char* text, const char* platform, char* outId, int outIdLen, double* outScore) {
    auto scored = scoreAll(text ? text : "", platform ? platform : "auto");
    if (scored.empty()) return 0;
    if (outId && outIdLen > 0) {
        std::snprintf(outId, static_cast<size_t>(outIdLen), "%s", scored[0].id.c_str());
    }
    if (outScore) *outScore = scored[0].score;
    return 1;
}

/* Top 3 matches as "id:score;id:score;..." (empty string when no match). */
int triage_top(const char* text, const char* platform, char* out, int outLen) {
    auto scored = scoreAll(text ? text : "", platform ? platform : "auto");
    if (out && outLen > 0) out[0] = '\0';
    int written = 0;
    for (size_t i = 0; i < scored.size() && i < 3; i++) {
        written += std::snprintf(out ? out + written : nullptr, outLen > written ? static_cast<size_t>(outLen - written) : 0,
                                 "%s:%.1f%s", scored[i].id.c_str(), scored[i].score, i + 1 < scored.size() ? ";" : "");
    }
    return written;
}

}  /* extern "C" */

#ifndef EMSCRIPTEN
int main(int argc, char** argv) {
    if (argc < 2) {
        std::fprintf(stderr, "usage: triage_scorer \"problem text\" [platform]\n");
        return 2;
    }
    std::string platform = argc >= 3 ? argv[2] : "auto";
    auto scored = scoreAll(argv[1], platform);
    if (scored.empty()) {
        std::printf("no match\n");
        return 1;
    }
    for (size_t i = 0; i < scored.size() && i < 5; i++) {
        std::printf("%-18s score %-6.1f platform %-10s hits: %s\n",
                    scored[i].id.c_str(), scored[i].score, scored[i].platform.c_str(), scored[i].hits.c_str());
    }
    return 0;
}
#endif
