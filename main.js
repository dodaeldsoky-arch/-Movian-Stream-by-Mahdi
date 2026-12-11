var page = require('showtime/page');
var service = require('showtime/service');
var http = require('showtime/http');

var store = require('showtime/store');
var favStore = store.create('mahdi_favorites');
var domStore = store.create('mahdi_domains');
var GITHUB_CONFIG_URL = "https://raw.githubusercontent.com/dodaeldsoky-arch/-Movian-Stream-by-Mahdi/main/config.json";
var REMOTE_NOTICE = "";

function loadSavedDomains() {
    try {
        if (domStore.qfilm) QFILM_URL = domStore.qfilm;
        if (domStore.akwam) AKWAM_URL = domStore.akwam;
        if (domStore.shahid4u) {}
    } catch (e) {}
}

function syncCloudAndDomains() {
    loadSavedDomains();
    try {
        var cRes = http.request(GITHUB_CONFIG_URL, { timeout: 5000, headers: { "User-Agent": UA } }).toString();
        var cfg = JSON.parse(cRes);
        if (cfg) {
            if (cfg.qfilm) { QFILM_URL = cfg.qfilm; domStore.qfilm = cfg.qfilm; }
            if (cfg.akwam) { AKWAM_URL = cfg.akwam; domStore.akwam = cfg.akwam; }
            if (cfg.shahid4u) {}
            if (cfg.notice) REMOTE_NOTICE = cfg.notice;
        }
    } catch (e) {}
}

function getFavList() {
    try { return favStore.items ? JSON.parse(favStore.items) : []; } catch (e) { return []; }
}

function saveFavList(arr) {
    try { favStore.items = JSON.stringify(arr); } catch (e) {}
}

function toggleFavorite(itemObj) {
    var list = getFavList();
    var out = [], found = false, i = 0;
    while (i !== list.length) {
        if (list[i].route === itemObj.route) { found = true; }
        else { out.push(list[i]); }
        i++;
    }
    if (!found) {
        if (out.length >= 60) out.pop();
        out.unshift(itemObj);
    }
    saveFavList(out);
    return !found;
}

function isFavorite(routeStr) {
    var list = getFavList(), i = 0;
    while (i !== list.length) {
        if (list[i].route === routeStr) return true;
        i++;
    }
    return false;
}

var QFILM_URL = "https://" + "a.qfilm.tv";
var AKWAM_URL = "https://" + "akwam.ss";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

service.create("Stream by Mahdi", "my_video_plugin:start", "video", true, Plugin.path + "icon.png");

function getIdx(arr, idx) {
    if (!arr || arr.length <= idx) return null;
    return arr.slice(idx, idx + 1).join("");
}

function unpackPacker(html) {
    var match = html.match(/eval\(function\(p,a,c,k,e,[dr]\)\{[\s\S]*?\}\('([\s\S]*?)',\s*(\d+),\s*(\d+),\s*'([\s\S]*?)'\.split\('\|'\)/);
    if (!match) return html;
    var p = getIdx(match, 1), a = parseInt(getIdx(match, 2), 10), c = parseInt(getIdx(match, 3), 10), k = getIdx(match, 4).split('|');
    function baseN(num, radix) {
        var chars = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
        if (num === 0) return "0";
        var res = "";
        while (num > 0) { res = chars.charAt(num % radix) + res; num = Math.floor(num / radix); }
        return res;
    }
    while (c--) {
        var word = getIdx(k, c);
        if (word) p = p.replace(new RegExp('\\b' + baseN(c, a) + '\\b', 'g'), word);
    }
    return p;
}

function selectBest720Stream(masterUrl, referer) {
    try {
        var m3u8Content = http.request(masterUrl, { headers: { 'User-Agent': UA, 'Referer': referer } }).toString();
        if (m3u8Content.indexOf('#EXT-X-STREAM-INF') === -1) return masterUrl;
        var lines = m3u8Content.split('\n'), streams = [], baseUrl = masterUrl.substring(0, masterUrl.lastIndexOf('/') + 1);
        for (var i = 0; i < lines.length; i++) {
            var line = getIdx(lines, i).trim();
            if (line.indexOf('#EXT-X-STREAM-INF') === 0) {
                var resMatch = line.match(/RESOLUTION=\d+x(\d+)/i);
                var height = resMatch ? parseInt(getIdx(resMatch, 1), 10) : 0;
                var nextLine = (getIdx(lines, i + 1) || "").trim();
                if (nextLine && nextLine.indexOf('#') !== 0) {
                    streams.push({ height: height, url: nextLine.indexOf('http') === 0 ? nextLine : baseUrl + nextLine });
                }
            }
        }
        if (streams.length > 0) {
            for (var j = 0; j < streams.length; j++) { var s1 = streams.slice(j, j + 1).pop(); if (s1.height === 720) return s1.url; }
            var bestMid = null;
            for (var k = 0; k < streams.length; k++) { var s2 = streams.slice(k, k + 1).pop(); if (s2.height >= 480 && s2.height < 1080 && (!bestMid || s2.height > bestMid.height)) bestMid = s2; }
            if (bestMid) return bestMid.url;
            return streams.slice(0, 1).pop().url;
        }
    } catch (e) {}
    return masterUrl;
}
new page.Route("my_video_plugin:s2cat:(.*):(.*):(.*)", function(page, ePath, pNum, cTitle) {
    page.type = "directory"; var path = unescape(ePath), title = unescape(cTitle); page.metadata.title = title + " - P" + pNum;
    loadAkwamItems(page, AKWAM_URL + path + pNum, null, pNum);
    var nextP = parseInt(pNum, 10) + 1; page.appendItem("my_video_plugin:s2cat:" + ePath + ":" + nextP + ":" + escape(title), "directory", { title: ">>> Next Page (Page " + nextP + ")" });
});

new page.Route("my_video_plugin:s2search:(.*)", function(page, q) {
    page.type = "directory"; page.metadata.title = "Akwam Search: " + q;
    loadAkwamItems(page, AKWAM_URL + "/search?q=" + encodeURIComponent(q) + "&page=1", "my_video_plugin:s2sp:" + escape(q) + ":", 1);
});

new page.Route("my_video_plugin:s2sp:(.*):(.*)", function(page, eq, pNum) {
    page.type = "directory"; var q = unescape(eq); page.metadata.title = "Search: " + q + " (P" + pNum + ")";
    loadAkwamItems(page, AKWAM_URL + "/search?q=" + encodeURIComponent(q) + "&page=" + pNum, "my_video_plugin:s2sp:" + eq + ":", pNum);
});

new page.Route("my_video_plugin:akseries:(.*):(.*)", function(page, eUrl, eTitle) {
    page.type = "directory"; var url = unescape(eUrl), title = unescape(eTitle); page.metadata.title = title;
    try {
        var html = http.request(url, { headers: { 'User-Agent': UA, 'Referer': AKWAM_URL + "/" } }).toString();
        var epMatches = html.match(/href="(https?:\/\/[^"]+\/episode\/[0-9]+\/[^"]+)"/g) || [];
        var seen = {};
        for (var i = 0; i < epMatches.length; i++) {
            var m = getIdx(epMatches, i).match(/href="([^"]+)"/);
            var epUrl = getIdx(m, 1);
            if (epUrl && !seen[epUrl]) {
                seen[epUrl] = true;
                var epName = decodeURIComponent(epUrl.split('/').pop().replace(/-/g, ' '));
                page.appendItem("my_video_plugin:akplay:" + escape(epUrl) + ":" + escape(epName), "video", { title: epName });
            }
        }
    } catch (e) { page.error("Series Error: " + e); }
    page.loading = false;
});

new page.Route("my_video_plugin:akplay:(.*):(.*)", function(page, eUrl, eTitle) {
    page.type = "video"; var url = unescape(eUrl), title = unescape(eTitle);
    try {
        var itemHtml = http.request(url, { headers: { 'User-Agent': UA, 'Referer': AKWAM_URL + "/" } }).toString();
        var watchMatch = itemHtml.match(/href="(https?:\/\/[^"]+\/watch\/[0-9]+\/[0-9]+\/[^"]+)"/);
        var watchUrl = getIdx(watchMatch, 1);
        if (watchUrl) {
            var watchHtml = http.request(watchUrl, { headers: { 'User-Agent': UA, 'Referer': url } }).toString();
            var mp4Match = watchHtml.match(/(https?:\/\/[^"'\s]+\.mp4)/i);
            var mp4Url = getIdx(mp4Match, 1);
            if (mp4Url) {
                page.source = "videoparams:" + JSON.stringify({ title: title, no_fs_scan: true, canonicalUrl: mp4Url, sources: [{ url: mp4Url, mimetype: "video/mp4" }], headers: { 'User-Agent': UA, 'Referer': watchUrl } });
                return;
            }
        }
        page.error("MP4 stream not found.");
    } catch (e) { page.error("Akwam Play Error: " + e); }
});

new page.Route("my_video_plugin:qfplay:(.*):(.*)", function(page, eUrl, eTitle) {
    page.type = "video"; var url = unescape(eUrl), title = unescape(eTitle);
    try {
        var movieHtml = http.request(url, { headers: { 'User-Agent': UA, 'Referer': QFILM_URL + "/" } }).toString();
        var finalStream = null, streamReferer = url;
        var embedMatch = movieHtml.match(/<meta[^>]+itemprop=["']contentUrl["'][^>]+content=["']([^"']+)["']/i) || movieHtml.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        var embedUrl = getIdx(embedMatch, 1);
        if (embedUrl) {
            if (embedUrl.indexOf('//') === 0) embedUrl = 'https:' + embedUrl;
            streamReferer = embedUrl;
            var embedHtml = http.request(embedUrl, { headers: { 'User-Agent': UA, 'Referer': url } }).toString();
            var unpackedHtml = unpackPacker(embedHtml);
            var streamMatch = unpackedHtml.match(/(https?:\/\/[^"'\s\\]+\.(?:m3u8|mp4)[^"'\s\\]*)/i) || embedHtml.match(/(https?:\/\/[^"'\s\\]+\.(?:m3u8|mp4)[^"'\s\\]*)/i);
            var foundStream = getIdx(streamMatch, 1);
            if (foundStream) finalStream = foundStream.replace(/\\\//g, '/');
        }
        if (!finalStream) {
            var directMatch = movieHtml.match(/(https?:\/\/[^"'\s\\]+\.(?:m3u8|mp4)[^"'\s\\]*)/i);
            var directStream = getIdx(directMatch, 1);
            if (directStream) finalStream = directStream.replace(/\\\//g, '/');
        }
        if (finalStream) {
            if (finalStream.indexOf('.m3u8') !== -1) finalStream = selectBest720Stream(finalStream, streamReferer);
            page.source = "videoparams:" + JSON.stringify({ title: title, no_fs_scan: true, canonicalUrl: finalStream, sources: [{ url: finalStream, mimetype: finalStream.indexOf('.mp4') !== -1 ? "video/mp4" : "application/vnd.apple.mpegurl" }], headers: { 'User-Agent': UA, 'Referer': streamReferer } });
        } else { page.error("Stream not found."); }
    } catch (e) { page.error("Play Error: " + e); }
});
function loadQFilmItems(page, targetUrl, nextRoutePrefix, currentPage) {
    try {
        var html = http.request(targetUrl, { headers: { 'User-Agent': UA, 'Referer': QFILM_URL + "/" } }).toString();
        var items = html.split('class="pm-video-thumb"'), count = 0;
        for (var i = 1; i < items.length; i++) {
            var block = getIdx(items, i);
            var urlMatch = block.match(/href="(https?:\/\/[^"]+\/watch\.php[^"]+)"/);
            var titleMatch = block.match(/title="([^"]+)"/);
            var imgMatch = block.match(/data-echo="([^"]+)"/) || block.match(/src="(https?:\/\/[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i);
            var movieUrl = getIdx(urlMatch, 1);
            if (movieUrl) {
                var cleanTitle = (getIdx(titleMatch, 1) || ("Movie " + i)).replace(/مشاهدة|فيلم|مترجم|اون لاين|HD|كامل/g, "").trim() || ("Movie " + i);
                page.appendItem("my_video_plugin:qfplay:" + escape(movieUrl) + ":" + escape(cleanTitle), "video", { title: cleanTitle, icon: getIdx(imgMatch, 1) || "" });
                count++;
            }
        }
        if (count >= 10 && nextRoutePrefix) { var nextPage = parseInt(currentPage, 10) + 1; page.appendItem(nextRoutePrefix + nextPage, "directory", { title: ">>> Next Page (Page " + nextPage + ")" }); }
        else if (count === 0) { page.appendPassiveItem("label", null, { title: "No items found." }); }
    } catch (e) { page.error("QFilm Error: " + e); }
    page.loading = false;
}

function loadAkwamItems(page, targetUrl, nextRoutePrefix, currentPage) {
    try {
        var html = http.request(targetUrl, { headers: { 'User-Agent': UA, 'Referer': AKWAM_URL + "/" } }).toString();
        var items = html.split('class="entry-box'), count = 0;
        for (var i = 1; i < items.length; i++) {
            var block = getIdx(items, i);
            var urlMatch = block.match(/href="(https?:\/\/[^"]+\/(?:movie|series|shows|episode)\/[0-9]+\/[^"]+)"/);
            var titleMatch = block.match(/<h3[^>]*>[\s\S]*?<a[^>]*>([^<]+)<\/a>/i) || block.match(/alt="([^"]+)"/);
            var imgMatch = block.match(/data-src="([^"]+)"/) || block.match(/src="(https?:\/\/[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i);
            var itemUrl = getIdx(urlMatch, 1);
            if (itemUrl) {
                var cleanTitle = (getIdx(titleMatch, 1) || ("Item " + i)).trim();
                var poster = getIdx(imgMatch, 1) || "";
                if (poster.indexOf('placeholder.png') !== -1) poster = "";
                if (itemUrl.indexOf('/series/') !== -1 || itemUrl.indexOf('/shows/') !== -1) {
                    page.appendItem("my_video_plugin:akseries:" + escape(itemUrl) + ":" + escape(cleanTitle), "directory", { title: "[Series] " + cleanTitle, icon: poster });
                } else {
                    page.appendItem("my_video_plugin:akplay:" + escape(itemUrl) + ":" + escape(cleanTitle), "video", { title: cleanTitle, icon: poster });
                }
                count++;
            }
        }
        if (count >= 10 && nextRoutePrefix) { var nextPage = parseInt(currentPage, 10) + 1; page.appendItem(nextRoutePrefix + nextPage, "directory", { title: ">>> Next Page (Page " + nextPage + ")" }); }
        else if (count === 0) { page.appendPassiveItem("label", null, { title: "No items found." }); }
    } catch (e) { page.error("Akwam Error: " + e); }
    page.loading = false;
}

var S4_URL = "https://shhed4u.net"; loadSavedDomains();

function s4Enc(s) {
    var str = encodeURIComponent(String(s || "")), out = "", i = 0;
    while (i !== str.length) {
        var h = str.charCodeAt(i).toString(16);
        out += (h.length === 1 ? "0" : "") + h;
        i++;
    }
    return out;
}

function s4Dec(hex) {
    var str = String(hex || ""), out = "", i = 0;
    while (i !== str.length) {
        out += String.fromCharCode(parseInt(str.substr(i, 2), 16));
        i += 2;
    }
    try { return decodeURIComponent(out); } catch (e) { return out; }
}

function s4Clean(t) {
    return String(t || "")
        .replace(new RegExp("\\x3c[^\\x3e]+\\x3e", "g"), " ")
        .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;/g, "'")
        .replace(/&#8211;/g, "-").replace(/&#8217;/g, "'").replace(/&nbsp;/g, " ")
        .replace(new RegExp("\\s+", "g"), " ").trim();
}

function s4AbsUrl(u) {
    if (!u) return "";
    if (u.indexOf("//") === 0) return "https:" + u;
    if (u.indexOf("http") === 0) return u;
    return S4_URL + (u.indexOf("/") === 0 ? "" : "/") + u;
}

function s4SafeUrl(u) {
    if (!u) return "";
    try {
        while (u.indexOf("%25") !== -1) u = decodeURI(u);
        u = decodeURI(u);
    } catch (e) {}
    return encodeURI(u);
}

function s4Pick720Or480(masterUrl, refUrl) {
    if (masterUrl && masterUrl.indexOf("http://") === 0 && masterUrl.indexOf("/hls2/") !== -1) masterUrl = "https://" + masterUrl.slice(7);
    var mText = "";
    var tryRefs = [refUrl || "", ""];
    var r = 0;
    while (r !== tryRefs.length) {
        try {
            var hdrs = { "User-Agent": UA, "Accept-Encoding": "identity" };
            if (tryRefs[r]) hdrs["Referer"] = tryRefs[r];
            mText = http.request(masterUrl, { timeout: 12000, headers: hdrs }).toString();
            if (mText && mText.indexOf("#EXTM3U") !== -1) break;
        } catch (e) {}
        r++;
    }
    if (mText && mText.indexOf("#EXTM3U") !== -1) {
        var lines = mText.split(/\r?\n/);
        var baseDir = masterUrl.substring(0, masterUrl.lastIndexOf("/") + 1);
        var list = [], curH = 0, i = 0;
        while (i !== lines.length) {
            var ln = lines[i].trim(); i++;
            if (!ln) continue;
            if (ln.indexOf("#EXT-X-STREAM-INF") === 0) {
                var resM = ln.match(/RESOLUTION=\d+x(\d+)/i);
                curH = resM ? parseInt(resM[1], 10) : 0;
            } else if (ln.indexOf("#") !== 0) {
                var fullU = (ln.indexOf("http") === 0) ? ln : (baseDir + ln);
                list.push({ url: fullU, h: curH });
                curH = 0;
            }
        }
        if (list.length !== 0) {
            var b = 0; while (b !== list.length) { if (list[b].h === 480) return list[b].url; b++; }
            var a = 0; while (a !== list.length) { if (list[a].h === 720) return list[a].url; a++; }
            var c = 0; while (c !== list.length) { if (list[c].h && list[c].h !== 1080) return list[c].url; c++; }
            return list[0].url;
        }
    }
    if (masterUrl.indexOf("/master.m3u8") !== -1) {
        return masterUrl.replace("/master.m3u8", "/index-v1-a1.m3u8");
    }
    return masterUrl;
}

function s4DecodeVoePayload(rawV, useRot) {
    try {
        var step1 = rawV.replace(/@\$|\^\^|~@|%\?|\*~|!!|#&/g, "");
        if (useRot) {
            step1 = step1.replace(/[a-zA-Z]/g, function(c) {
                var code = c.charCodeAt(0) + 13;
                return String.fromCharCode((c <= "Z" ? 90 : 122) >= code ? code : code - 26);
            });
        }
        var dec1 = Duktape.dec("base64", step1).toString();
        var shifted = "", si = 0;
        while (si !== dec1.length) {
            shifted += String.fromCharCode(dec1.charCodeAt(si) - 3);
            si++;
        }
        var jsonStr = Duktape.dec("base64", shifted.split("").reverse().join("")).toString();
        var srcM = jsonStr.match(new RegExp("\"(?:source|file|hls)\"\\s*:\\s*\"([^\"]+)\"", "i"));
        if (srcM && srcM[1]) return srcM[1].replace(/\\\//g, "/");
    } catch (e) {}
    return null;
}

function s4ResolveVoe(embedUrl) {
    try {
        var vHtml = http.request(embedUrl, {
            headers: { "User-Agent": UA, "Referer": S4_URL + "/", "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "ar,en-US;q=0.9,en;q=0.8", "Accept-Encoding": "identity" }
        }).toString();
        var redir = vHtml.match(new RegExp("window\\.location\\.href\\s*=\\s*[\"']([^\"']+)[\"']", "i"));
        if (redir && redir[1]) {
            embedUrl = redir[1];
            vHtml = http.request(embedUrl, {
                headers: { "User-Agent": UA, "Referer": S4_URL + "/", "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "ar,en-US;q=0.9,en;q=0.8", "Accept-Encoding": "identity" }
            }).toString();
        }
        var jMatch = vHtml.match(new RegExp("\\x3cscript[^\\x3e]+type=[\"']application/json[\"'][^\\x3e]*\\x3e\\s*\\[\"([^\"]+)\"\\]", "i"));
        if (jMatch && jMatch[1]) {
            var m3u8Url = s4DecodeVoePayload(jMatch[1], false) || s4DecodeVoePayload(jMatch[1], true);
            if (m3u8Url) return { url: s4Pick720Or480(m3u8Url, embedUrl), ref: embedUrl };
        }
        var b64M = vHtml.match(new RegExp("[\"'](aHR0c[A-Za-z0-9+/=]{20,})[\"']"));
        if (b64M && b64M[1]) {
            var u2 = Duktape.dec("base64", b64M[1]).toString();
            if (u2.indexOf(".m3u8") !== -1 || u2.indexOf(".mp4") !== -1) {
                return { url: u2.indexOf(".m3u8") !== -1 ? s4Pick720Or480(u2, embedUrl) : u2, ref: embedUrl };
            }
        }
    } catch (e) {}
    return null;
}

function s4ResolvePackedOrDirect(embedUrl) {
    try {
        // 1. Vidara API support
        var vidM = embedUrl.match(new RegExp("vidara\\.[^/]+/(?:e|v)/([A-Za-z0-9_-]+)", "i"));
        if (vidM && vidM[1]) {
            var vRes = http.request("https://" + "vidara.to/api/stream", {
                method: "POST",
                headers: { "Content-Type": "application/json", "User-Agent": UA, "Referer": embedUrl, "Origin": "https://" + "vidara.to" },
                postdata: JSON.stringify({ filecode: vidM[1] })
            }).toString();
            var vUrl = vRes.match(new RegExp("\"streaming_url\"\\s*:\\s*\"([^\"]+)\"", "i"));
            if (vUrl && vUrl[1]) {
                var vu = vUrl[1].replace(/\\\//g, "/");
                return { url: s4Pick720Or480(vu, embedUrl), ref: "https://" + "vidara.to/" };
            }
        }

        var h = http.request(embedUrl, {
            headers: { "User-Agent": UA, "Referer": S4_URL + "/", "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "ar,en-US;q=0.9,en;q=0.8", "Accept-Encoding": "identity" }
        }).toString();

        // 2. Ok.ru support (popular for WWE & Movies)
        if (embedUrl.indexOf("ok.ru") !== -1) {
            var okM = h.match(new RegExp("ondemandHls\\\"[\\s]*:[\\s]*\\\"([^\\\"]+)\\\"", "i")) || h.match(new RegExp("(https?:\\/\\/[^\"'\\s]+\\.m3u8[^\"'\\s]*)", "i"));
            if (okM && okM[1]) {
                var oku = okM[1].replace(/\\u0026/g, "&").replace(/\\\//g, "/");
                return { url: s4Pick720Or480(oku, embedUrl), ref: "https://ok.ru" };
            }
        }

        // 3. Packed & Direct HLS/MP4 (including relative /hls2/... paths)
        var unp = (typeof unpackPacker === "function") ? (h + " " + unpackPacker(h)) : h;
        var m = unp.match(new RegExp("(https?://[^\"'\\s\\\\]+\\.(?:m3u8|mp4)[^\"'\\s\\\\]*)", "i"));
        if (!m) {
            var relM = unp.match(new RegExp("[\"'](/hls[^\"'\\s\\\\]+\\.m3u8[^\"'\\s\\\\]*)[\"']", "i"));
            if (relM && relM[1]) {
                var orig = embedUrl.match(new RegExp("^(https?://[^/]+)", "i"));
                if (orig) m = [relM[1], orig[1] + relM[1]];
            }
        }
        if (m && m[1]) {
            var u = m[1].replace(/\\\//g, "/");
            if (u.indexOf("http://") === 0 && u.indexOf("/hls2/") !== -1) u = "https://" + u.slice(7);
            if (u.indexOf(".m3u8") !== -1) u = s4Pick720Or480(u, embedUrl);
            return { url: u, ref: embedUrl };
        }
    } catch (e) {}
    return null;
}

function s4VerifyStreamAlive(streamObj, watchUrl) {
    if (!streamObj || !streamObj.url) return false;
    var modes = [false, true];
    for (var m = 0; m !== modes.length; m++) {
        try {
            var hdrs = { "User-Agent": UA, "Accept-Encoding": "identity" };
            if (!modes[m]) hdrs["Referer"] = streamObj.ref || watchUrl;
            if (streamObj.url.indexOf(".mp4") !== -1) hdrs["Range"] = "bytes=0-1023";
            var res = http.request(streamObj.url, { timeout: 5500, headers: hdrs });
            var body = res ? res.toString() : "";
            var ok = (streamObj.url.indexOf(".m3u8") !== -1) ? (body.indexOf("#EXTM3U") !== -1 || body.indexOf("#EXT-X-") !== -1) : (body.length > 100);
            if (ok) {
                streamObj.noRef = modes[m];
                return true;
            }
        } catch (e) {}
    }
    if (false) {
        // If index-v1-a1.m3u8 failed, try index-v2-a1.m3u8 (480p variant)
        if (streamObj.url.indexOf("/index-v1-a1.m3u8") !== -1) {
            var altUrl = streamObj.url.replace("/index-v1-a1.m3u8", "/index-v2-a1.m3u8");
            try {
                var res2 = http.request(altUrl, { timeout: 5000, headers: { "User-Agent": UA, "Referer": streamObj.ref || watchUrl, "Accept-Encoding": "identity" } });
                if (res2 && res2.toString().indexOf("#EXTM3U") !== -1) {
                    streamObj.url = altUrl;
                    return true;
                }
            } catch (e2) {}
        }
        return false;
    }
}

function s4ExtractStream(watchUrl) {
    try {
        var resp = http.request(s4SafeUrl(watchUrl), {
            headers: { "User-Agent": UA, "Referer": S4_URL + "/", "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "ar,en-US;q=0.9,en;q=0.8", "Accept-Encoding": "identity" }
        });
        var wHtml = resp.toString();
        var cookies = "";
        if (resp.multiheaders && resp.multiheaders["Set-Cookie"]) {
            var sc = resp.multiheaders["Set-Cookie"];
            if (typeof sc === "string") cookies = sc.split(";")[0];
            else {
                var cArr = [], ci = 0;
                while (ci !== sc.length) { cArr.push(sc[ci].split(";")[0]); ci++; }
                cookies = cArr.join("; ");
            }
        }
        var srvM = wHtml.match(new RegExp("const servers = (\\[.*?\\]);"));
        var keyM = wHtml.match(new RegExp("const watchResolveKey = \"([^\"]+)\""));
        var csrfM = wHtml.match(new RegExp("const csrfToken = \"([^\"]+)\""));
        if (!srvM || !keyM || !csrfM) return null;
        var srvs = JSON.parse(srvM[1]), key = keyM[1], csrf = csrfM[1];
        srvs.sort(function(a, b) {
            var r = function(n) { return (n === "vidara" || n === "vidaraa" || n === "earnvids" || n === "lulustream" || n === "luluvdoo" || n === "vinovo" || n === "byse") ? 1 : (n === "ok" || n === "uqload" || n === "abstream" ? 2 : (n === "voe" ? 3 : 4)); };
            return r(a.name) - r(b.name);
        });
        var i = 0;
        while (i !== srvs.length) {
            var s = srvs[i]; i++;
            if (s.name === "doodstream") continue;
            try {
                var pHdr = {
                    "User-Agent": UA, "Accept": "application/json", "Content-Type": "application/json",
                    "Origin": S4_URL, "X-CSRF-TOKEN": csrf, "X-Requested-With": "XMLHttpRequest",
                    "Referer": s4SafeUrl(watchUrl), "Accept-Encoding": "identity"
                };
                if (cookies) pHdr["Cookie"] = cookies;
                var rText = http.request(S4_URL + "/watch/resolve", {
                    method: "POST", headers: pHdr,
                    postdata: JSON.stringify({ key: key, token: s.resolve_token, human_signal: { version: 1, elapsed_ms: 4200, visible_ms: 4100, pointer: 12, click: 2, touch: 0, scroll: 3, key: 0 } })
                }).toString();
                var rObj = JSON.parse(rText);
                if (!rObj || !rObj.url) continue;
                var mHdr = { "User-Agent": UA, "Referer": s4SafeUrl(watchUrl), "Accept-Encoding": "identity" };
                if (cookies) mHdr["Cookie"] = cookies;
                var mHtml = http.request(s4AbsUrl(rObj.url), { headers: mHdr }).toString();
                var ifrM = mHtml.match(new RegExp("\\x3ciframe[^\\x3e]+src=[\"']([^\"']+)[\"']", "i"));
                if (!ifrM || !ifrM[1]) continue;
                var stream = (ifrM[1].indexOf("voe") !== -1) ? s4ResolveVoe(ifrM[1]) : null;
                if (!stream) stream = s4ResolvePackedOrDirect(ifrM[1]);
                if (stream && stream.url && s4VerifyStreamAlive(stream, watchUrl)) return stream;
            } catch (es) {}
        }
    } catch (e) {}
    return null;
}

function s4ParseCards(page, html, nextPrefix, pageNum, hTitleEnc) {
    var seen = {}, count = 0;
    var cleanH = html.replace(/href='/g, "href=\"").replace(/href=\"\/(film|series|episode|show|post)\//g, "href=\"https://shhed4u.net");
    var parts = cleanH.split("href=\"https://shhed4u.net");
    var i = 1;
    while (i !== parts.length) {
        var block = parts[i].slice(0, 1800); i++;
        var pathEnd = block.indexOf("\"");
        if (pathEnd === -1) continue;
        var relPath = block.slice(0, pathEnd);
        if (relPath.indexOf("/film/") !== 0 && relPath.indexOf("/series/") !== 0 && relPath.indexOf("/episode/") !== 0 && relPath.indexOf("/show/") !== 0 && relPath.indexOf("/post/") !== 0) continue;
        var url = "https://shhed4u.net" + relPath;

        var tM = block.match(new RegExp("title=[\"\x27]([^\"\x27]+)[\"\x27]", "i")) || block.match(new RegExp("alt=[\"\x27]([^\"\x27]+)[\"\x27]", "i")) || block.match(new RegExp("\\x3ch[234][^\\x3e]*\\x3e([\\s\\S]*?)\\x3c/h[234]\\x3e", "i"));
        var title = tM ? s4Clean(tM[1]) : "";
        if (!title || title.length === 1) continue;

        var imgM = block.match(new RegExp("(?:data-src|data-lazy-src|src)=[\"\x27](https?://shhed4u\\.net/photos/[^\"\x27]+)[\"\x27]", "i"));
        var icon = imgM ? imgM[1] : (Plugin.path + "icon.png");

        var isEp = (url.indexOf("/episode/") !== -1);
        var isSer = (url.indexOf("/series/") !== -1);
        var displayTitle = title;
        if (isEp) {
            displayTitle = title.replace(new RegExp("\\s*(?:الحلقة|حلقة|Episode|Ep)\\s*[0-9]+.*$", "i"), "").trim() || title;
        }
        var dedupKey = (isEp || isSer) ? ("SER:" + displayTitle) : url;
        if (seen[dedupKey]) continue;
        seen[dedupKey] = true;

        var route = (isSer || isEp) ? ("my_video_plugin:s4series:" + s4Enc(url) + ":" + s4Enc(displayTitle) + ":" + s4Enc(icon)) : ("my_video_plugin:s4item:" + s4Enc(url) + ":" + s4Enc(displayTitle) + ":" + s4Enc(icon));
        page.appendItem(route, "directory", { title: displayTitle, icon: icon });
        count++;
    }
    if (count >= 8 && nextPrefix) {
        var nextP = parseInt(pageNum, 10) + 1;
        page.appendItem(nextPrefix + nextP + ":" + (hTitleEnc || "50616765"), "directory", { title: "Next Page (" + nextP + ") >>>" });
    } else if (count === 0) {
        page.appendPassiveItem("label", null, { title: "No items found." });
    }
}

new page.Route("my_video_plugin:shahid4u", function(page) {
    page.type = "directory"; page.metadata.title = "Shahid4u";
    page.appendItem("my_video_plugin:s4search:", "search", { title: "Search Shahid4u..." });
    var cats = [
        { title: "Latest Added (Home)", path: "/" },
        { title: "Arabic Movies", path: "/category/\u0627\u0641\u0644\u0627\u0645-\u0639\u0631\u0628\u064a" },
        { title: "Foreign Movies", path: "/category/\u0627\u0641\u0644\u0627\u0645-\u0627\u062c\u0646\u0628\u064a" },
        { title: "Indian Movies", path: "/category/\u0627\u0641\u0644\u0627\u0645-\u0647\u0646\u062f\u064a" },
        { title: "Turkish Movies", path: "/category/\u0627\u0641\u0644\u0627\u0645-\u062a\u0631\u0643\u064a\u0629" },
        { title: "Asian Movies", path: "/category/\u0627\u0641\u0644\u0627\u0645-\u0627\u0633\u064a\u0648\u064a\u0629" },
        { title: "Anime Movies", path: "/category/\u0627\u0641\u0644\u0627\u0645-\u0627\u0646\u0645\u064a" },
        { title: "Arabic Series", path: "/category/\u0645\u0633\u0644\u0633\u0644\u0627\u062a-\u0639\u0631\u0628\u064a" },
        { title: "Ramadan 2026", path: "/category/\u0645\u0633\u0644\u0633\u0644\u0627\u062a-\u0631\u0645\u0636\u0627\u0646-2026" },
        { title: "Ramadan 2025", path: "/category/\u0645\u0633\u0644\u0633\u0644\u0627\u062a-\u0631\u0645\u0636\u0627\u0646-2025" },
        { title: "Foreign Series", path: "/category/\u0645\u0633\u0644\u0633\u0644\u0627\u062a-\u0627\u062c\u0646\u0628\u064a" },
        { title: "Turkish Series", path: "/category/\u0645\u0633\u0644\u0633\u0644\u0627\u062a-\u062a\u0631\u0643\u064a\u0629" },
        { title: "Korean & Asian Series", path: "/category/\u0645\u0633\u0644\u0633\u0644\u0627\u062a-\u0627\u0633\u064a\u0648\u064a\u0629" },
        { title: "Indian Series", path: "/category/\u0645\u0633\u0644\u0633\u0644\u0627\u062a-\u0647\u0646\u062f\u064a\u0629" },
        { title: "Dubbed Series", path: "/category/\u0645\u0633\u0644\u0633\u0644\u0627\u062a-\u0645\u062f\u0628\u0644\u062c\u0629" },
        { title: "Anime Series", path: "/category/\u0645\u0633\u0644\u0633\u0644\u0627\u062a-\u0627\u0646\u0645\u064a" },
        { title: "WWE Wrestling", path: "/category/\u0639\u0631\u0648\u0636-\u0645\u0635\u0627\u0631\u0639\u0629" },
        { title: "TV Shows", path: "/category/\u0628\u0631\u0627\u0645\u062c-\u062a\u0644\u0641\u0632\u064a\u0648\u0646\u064a\u0629" },
        { title: "Arabic Plays", path: "/category/\u0645\u0633\u0631\u062d\u064a\u0627\u062a-\u0639\u0631\u0628\u064a\u0629" }
    ];
    var i = 0;
    while (i !== cats.length) {
        var c = cats[i]; i++;
        page.appendItem("my_video_plugin:s4cat:" + s4Enc(c.path) + ":1:" + s4Enc(c.title), "directory", { title: c.title });
    }
    page.loading = false;
});

new page.Route("my_video_plugin:s4cat:(.*):(.*):(.*)", function(page, hPath, pNum, hTitle) {
    page.type = "directory";
    var path = s4Dec(hPath), title = s4Dec(hTitle), p = parseInt(pNum, 10) || 1;
    page.metadata.title = title + " - Page " + p;
    try {
        var cleanPath = path.replace(new RegExp("/+$"), "");
        var baseP = cleanPath ? cleanPath : "/";
        var url = s4SafeUrl(S4_URL + baseP + (p !== 1 ? ("?page=" + p) : ""));
        var html = http.request(url, { headers: { "User-Agent": UA, "Referer": S4_URL + "/", "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "ar,en-US;q=0.9,en;q=0.8", "Accept-Encoding": "identity" } }).toString();
        s4ParseCards(page, html, "my_video_plugin:s4cat:" + hPath + ":", p, hTitle);
    } catch (e) { page.error("Category Error: " + e); }
    page.loading = false;
});

new page.Route("my_video_plugin:s4search:(.*)", function(page, q) {
    page.type = "directory"; page.metadata.title = "Shahid4u Search: " + q;
    try {
        var url = S4_URL + "/search?s=" + encodeURIComponent(q);
        var html = http.request(url, { headers: { "User-Agent": UA, "Referer": S4_URL + "/", "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "ar,en-US;q=0.9,en;q=0.8", "Accept-Encoding": "identity" } }).toString();
        s4ParseCards(page, html, null, 1);
    } catch (e) { page.error("Search Error: " + e); }
    page.loading = false;
});

new page.Route("my_video_plugin:s4series:(.*):(.*):(.*)", function(page, hUrl, hTitle, hImg) {
    page.type = "directory";
    var url = s4Dec(hUrl), title = s4Dec(hTitle), img = s4Dec(hImg);
    page.metadata.title = title;
    try {
        var html = http.request(s4SafeUrl(url), { headers: { "User-Agent": UA, "Referer": S4_URL + "/", "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "ar,en-US;q=0.9,en;q=0.8", "Accept-Encoding": "identity" } }).toString();
        var eps = [], seen = {};
        var matches = html.match(new RegExp("href=[\"'](https?://shhed4u\\.net/episode/[^\"']+)[\"']", "gi")) || [];
        var i = 0;
        while (i !== matches.length) {
            var em = matches[i].match(new RegExp("href=[\"']([^\"']+)[\"']", "i")); i++;
            var epUrl = em ? s4AbsUrl(em[1]) : "";
            if (!epUrl || seen[epUrl]) continue;
            var sSlug = decodeURIComponent(url.split("/").pop()).replace(/-(?:الحلقة|حلقة|episode).*$/i, "").replace(/^مسلسل-/, "");
            var eSlug = decodeURIComponent(epUrl.split("/").pop());
            if (sSlug.length > 3 && eSlug.indexOf(sSlug) === -1) continue;
            seen[epUrl] = true;
            eps.push({ url: epUrl, title: decodeURIComponent(epUrl.split("/").pop().replace(/-/g, " ")) });
        }
        eps.reverse();
        var j = 0;
        while (j !== eps.length) {
            page.appendItem("my_video_plugin:s4item:" + s4Enc(eps[j].url) + ":" + s4Enc(eps[j].title) + ":" + s4Enc(img), "directory", { title: eps[j].title, icon: img });
            j++;
        }
        if (url.indexOf("/episode/") !== -1 && !seen[url]) {
            eps.unshift({ url: url, title: decodeURIComponent(url.split("/").pop().replace(/-/g, " ")) });
        }
        if (eps.length === 0) page.appendPassiveItem("label", null, { title: "No episodes found." });
    } catch (e) { page.error("Series Error: " + e); }
    page.loading = false;
});

new page.Route("my_video_plugin:s4item:(.*):(.*):(.*)", function(page, hUrl, hTitle, hImg) {
    page.type = "directory";
    var url = s4Dec(hUrl), title = s4Dec(hTitle), img = s4Dec(hImg);
    page.metadata.title = title;
    var watchUrl = url.replace(new RegExp("/(?:film|movie|episode|post|show|series|video)/", "i"), "/watch/");
    try {
        var itemH = http.request(s4SafeUrl(url), { timeout: 10000, headers: { "User-Agent": UA, "Referer": S4_URL + "/", "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "ar,en-US;q=0.9,en;q=0.8", "Accept-Encoding": "identity" } }).toString();
        var wM = itemH.match(new RegExp("href=[\"']((?:https?://shhed4u\\.net)?/watch/[^\"']+)[\"']", "i"));
        if (wM && wM[1]) watchUrl = s4AbsUrl(wM[1]);
    } catch (e) {}
    var curR = "my_video_plugin:s4item:" + hUrl + ":" + hTitle + ":" + hImg;
    page.appendItem("my_video_plugin:s4play:" + s4Enc(watchUrl) + ":" + s4Enc(title), "video", { title: "Play Now (720p/480p) - " + title, icon: img });
    page.appendItem("my_video_plugin:favtoggle:" + escape(curR) + ":" + escape(title) + ":" + escape(img) + ":SH", "directory", { title: isFavorite(curR) ? "★ Remove from Favorites" : "☆ Add to Favorites" });
    page.loading = false;
});

new page.Route("my_video_plugin:s4play:(.*):(.*)", function(page, hWatchUrl, hTitle) {
    page.type = "video";
    var watchUrl = s4Dec(hWatchUrl), title = s4Dec(hTitle);
    try {
        var stream = s4ExtractStream(watchUrl);
        if (stream && stream.url) {
            var isMp4 = (stream.url.indexOf(".mp4") !== -1);
            if (stream.url.indexOf("http://") === 0 && stream.url.indexOf("/hls2/") !== -1) stream.url = "https://" + stream.url.slice(7);
            var hdrs = stream.noRef ? { "User-Agent": UA } : { "User-Agent": UA, "Referer": stream.ref || watchUrl };
            page.source = "videoparams:" + JSON.stringify({
                title: title, no_fs_scan: true, canonicalUrl: stream.url, headers: hdrs,
                sources: [{ url: stream.url, mimetype: isMp4 ? "video/mp4" : "application/vnd.apple.mpegurl", headers: hdrs }]
            });

            return;
        }
        page.error("No playable stream found on Shahid4u.");
    } catch (e) { page.error("Play Error: " + e); }
});

new page.Route("my_video_plugin:favorites", function(page) {
    page.type = "directory";
    page.metadata.title = "My Favorites (PS3 Fast Storage)";
    var list = getFavList(), i = 0;
    if (list.length === 0) {
        page.appendPassiveItem("label", null, { title: "No favorites yet. Open any movie or series to add it!" });
    } else {
        while (i !== list.length) {
            var it = list[i]; i++;
            page.appendItem(it.route, "directory", { title: "[" + (it.provider || "HUB") + "] " + it.title, icon: it.icon || (Plugin.path + "icon.png") });
        }
    }
    page.loading = false;
});

new page.Route("my_video_plugin:favtoggle:(.*):(.*):(.*):(.*)", function(page, hRoute, hTitle, hIcon, hProv) {
    var r = unescape(hRoute), t = unescape(hTitle), ic = unescape(hIcon), pr = unescape(hProv);
    var added = toggleFavorite({ route: r, title: t, icon: ic, provider: pr });
    page.type = "directory";
    page.metadata.title = added ? "Added to Favorites!" : "Removed from Favorites!";
    page.appendPassiveItem("label", null, { title: (added ? "Saved: " : "Removed: ") + t });
    page.loading = false;
});

new page.Route("my_video_plugin:start", function(page) {
    syncCloudAndDomains();
    page.type = "directory"; page.metadata.title = "Stream by Mahdi v4.1.0";
    page.appendPassiveItem("label", null, { title: "Mahdi Adel" });
    page.appendPassiveItem("label", null, { title: "Telegram: @Mahdi196150" });
    if (REMOTE_NOTICE) page.appendPassiveItem("label", null, { title: "Update: " + REMOTE_NOTICE });
    var fCount = getFavList().length;
    page.appendItem("my_video_plugin:favorites", "directory", { title: "★ My Favorites (" + fCount + ")" });
    page.appendItem("my_video_plugin:site2", "directory", { title: "1. Stream Hub 1 [AK] (Movies & Series MP4)" });
    page.appendItem("my_video_plugin:site1", "directory", { title: "2. Stream Hub 2 [QF] (Movies 720p HD)" });
    page.appendItem("my_video_plugin:shahid4u", "directory", { title: "3. Stream Hub 3 [SH] (Movies, Series & Anime)" });
    page.appendItem("my_video_plugin:topcinema", "directory", { title: "4. Stream Hub 4 [TC]", icon: Plugin.path + "icon.png" });
    page.loading = false;
});

new page.Route("my_video_plugin:site1", function(page) {
    page.type = "directory"; page.metadata.title = "Q Film - Categories";
    page.appendItem("my_video_plugin:s1search:", "search", { title: "Search in Q Film..." });
    var cats = [{title:"Latest Movies",slug:"latest"},{title:"2026 Movies",slug:"2026-movies"},{title:"Foreign Movies",slug:"foreign-movies"},{title:"Arabic Movies",slug:"aflam-araby"},{title:"Egyptian Movies",slug:"egyptian-movies"},{title:"Indian Movies",slug:"indian-movies"},{title:"Asian Movies",slug:"asian-movies"},{title:"Turkish Movies",slug:"turkish-movies"},{title:"Animation",slug:"anime-movies"},{title:"Action",slug:"action-movies"},{title:"Horror",slug:"horror-movies"}];
    for (var i = 0; i < cats.length; i++) { var c = cats.slice(i, i + 1).pop(); page.appendItem("my_video_plugin:s1cat:" + c.slug + ":1:" + escape(c.title), "directory", { title: c.title }); }
    page.loading = false;
});

new page.Route("my_video_plugin:s1cat:(.*):(.*):(.*)", function(page, slug, pNum, cTitle) {
    page.type = "directory"; var title = unescape(cTitle); page.metadata.title = title + " - P" + pNum;
    var url = (slug === "latest") ? QFILM_URL + "/newvideos.php?page=" + pNum : QFILM_URL + "/category.php?cat=" + slug + "&page=" + pNum;
    loadQFilmItems(page, url, null, pNum);
    var nextP = parseInt(pNum, 10) + 1; page.appendItem("my_video_plugin:s1cat:" + slug + ":" + nextP + ":" + escape(title), "directory", { title: ">>> Next Page (Page " + nextP + ")" });
});

new page.Route("my_video_plugin:s1search:(.*)", function(page, q) {
    page.type = "directory"; page.metadata.title = "QFilm Search: " + q;
    loadQFilmItems(page, QFILM_URL + "/search.php?keywords=" + encodeURIComponent(q) + "&page=1", "my_video_plugin:s1sp:" + escape(q) + ":", 1);
});

new page.Route("my_video_plugin:s1sp:(.*):(.*)", function(page, eq, pNum) {
    page.type = "directory"; var q = unescape(eq); page.metadata.title = "Search: " + q + " (P" + pNum + ")";
    loadQFilmItems(page, QFILM_URL + "/search.php?keywords=" + encodeURIComponent(q) + "&page=" + pNum, "my_video_plugin:s1sp:" + eq + ":", pNum);
});

new page.Route("my_video_plugin:site2", function(page) {
    page.type = "directory"; page.metadata.title = "Akwam - Categories";
    page.appendItem("my_video_plugin:s2search:", "search", { title: "Search in Akwam..." });
    var akCats = [{title:"All Movies",path:"/movies?page="},{title:"2026 Movies",path:"/movies?year=2026&page="},{title:"Foreign Movies",path:"/movies?section=30&page="},{title:"Arabic Movies",path:"/movies?section=29&page="},{title:"Indian Movies",path:"/movies?section=31&page="},{title:"Asian Movies",path:"/movies?section=33&page="},{title:"Turkish Movies",path:"/movies?section=32&page="},{title:"Anime Movies",path:"/movies?category=30&page="},{title:"All Series",path:"/series?page="},{title:"TV Shows & WWE",path:"/shows?page="}];
    for (var i = 0; i < akCats.length; i++) { var c = akCats.slice(i, i + 1).pop(); page.appendItem("my_video_plugin:s2cat:" + escape(c.path) + ":1:" + escape(c.title), "directory", { title: c.title }); }
    page.loading = false;
});









var TC_URL = "https://topcinema.guru";

function pickPs3QualityFromPlaylist(m3u8Url, refererUrl) {
    try {
        var txt = http.request(m3u8Url, { headers: { 'User-Agent': UA, 'Referer': refererUrl || TC_URL } }).toString();
        if (txt.indexOf("#EXT-X-STREAM-INF") === -1) return m3u8Url;
        var lines = txt.split(/\r?\n/);
        var best720 = null, best480 = null, fallback = null;
        for (var i = 0; i < lines.length; i++) {
            var inf = lines[i];
            if (inf.indexOf("#EXT-X-STREAM-INF") !== -1) {
                var uri = "";
                for (var j = i + 1; j < lines.length; j++) {
                    var cand = lines[j].trim();
                    if (cand && cand.charAt(0) !== "#") { uri = cand; break; }
                }
                if (!uri) continue;
                if (uri.indexOf("http") !== 0) {
                    var base = m3u8Url.substring(0, m3u8Url.lastIndexOf("/") + 1);
                    uri = uri.charAt(0) === "/" ? (TC_URL + uri) : (base + uri);
                }
                if (!fallback) fallback = uri;
                var rm = inf.match(/RESOLUTION=\d+x(\d+)/i);
                var h = rm ? parseInt(rm[1], 10) : 0;
                if (h === 720 && !best720) best720 = uri;
                else if ((h === 480 || h === 360) && !best480) best480 = uri;
                else if (h > 0 && h <= 720 && !best720) best720 = uri;
            }
        }
        return best720 || best480 || fallback || m3u8Url;
    } catch (e) {
        return m3u8Url;
    }
}

function extractTcPoster(blockHtml) {
    var fallbackIcon = Plugin.path + "icon.png";
    if (!blockHtml) return fallbackIcon;
    var m = blockHtml.match(/data-bg=["']([^"']+)["']/i) ||
            blockHtml.match(/data-lazy-src=["']([^"']+)["']/i) ||
            blockHtml.match(/data-src=["']([^"']+)["']/i) ||
            blockHtml.match(/src=["'](https?:\/\/[^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i);
    if (!m || !m[1]) return fallbackIcon;
    var u = m[1].trim();
    if (u.indexOf("//") === 0) u = "https:" + u;
    if (/logo|icon|avatar|flag|sprite|blank|placeholder/i.test(u)) return fallbackIcon;
    return u;
}

function cleanTcTitle(raw, href) {
    var t = raw || "";
    try { t = decodeURIComponent(t); } catch (e) {}
    if (!t || t.trim().length < 2) {
        var slug = href.split("/").filter(Boolean).pop() || "";
        try { slug = decodeURIComponent(slug); } catch (e2) {}
        t = slug.replace(/-/g, " ");
    }
    t = t.replace(/^(مشاهدة وتحميل|مشاهدة|تحميل)\s+/i, "")
         .replace(/\s+(كامل|اون لاين|أون لاين|مترجم|مدبلج|hd|web-dl|bluray|1080p|720p|480p)(\s+(hd|web-dl|bluray|مترجم|مدبلج))*/gi, "")
         .replace(/\s+/g, " ")
         .trim();
    return t;
}

function extractSeriesBaseTitle(title) {
    return title
        .replace(/\s*(?:الموسم\s+\S+|الجزء\s+\S+|season\s+\d+|s\d+)\s*/gi, " ")
        .replace(/\s*(?:الحلقة|حلقة|episode|ep)\s*[:\-]?\s*\d+.*$/i, "")
        .replace(/\s+/g, " ")
        .trim();
}

function applyTcGridStyle(page) {
    try { page.metadata.glwView = "grid"; } catch (e0) {}
    try {
        if (page.options && typeof page.options.createBool === "function") {
            page.options.createBool("grid_view", "Grid View", true, function(v) {
                try { page.metadata.glwView = v ? "grid" : "list"; } catch (e1) {}
            });
        }
    } catch (e2) {}
}

function loadTopCinemaItems(page, targetUrl, buildNextRouteFn) {
    applyTcGridStyle(page);
    try {
        var res = http.request(targetUrl, { headers: { 'User-Agent': UA, 'Referer': TC_URL + "/" } });
        var html = res.toString();
        if (!html || html.indexOf("403 Forbidden") !== -1 || html.length < 2000) {
            html = http.request(TC_URL + "/", { headers: { 'User-Agent': UA, 'Referer': TC_URL + "/" } }).toString();
        }
        var seenHref = {}, seriesGroupIdx = {}, items = [], count = 0;
        var cardRe = /<a\b([^>]*)href=["'](https?:\/\/topcinema\.guru\/[^"'#?]+)["']([^>]*)>([\s\S]*?)<\/a>/gi;
        var m;
        while ((m = cardRe.exec(html)) !== null) {
            var attrs = (m[1] || "") + " " + (m[3] || "");
            var href = m[2];
            var inner = m[4] || "";
            if (/\/(category|episodes|page|wp-|tag|feed|actors|years|genre|production|login|register|dmca|contact)\b/i.test(href)) continue;
            if (href === TC_URL || href === TC_URL + "/") continue;
            if (seenHref[href]) continue;

            var titleAttr = attrs.match(/title=["']([^"']+)["']/i) || inner.match(/alt=["']([^"']+)["']/i) || inner.match(/class=["'][^"']*title[^"']*["'][^>]*>([^<]+)</i);
            var rawTitle = titleAttr ? titleAttr[1] : "";
            var title = cleanTcTitle(rawTitle, href);
            if (!title || title.length < 2) continue;

            var icon = extractTcPoster(inner + " " + attrs);
            seenHref[href] = true;

            var isEpisode = /الحلقة|حلقة|episode/i.test(rawTitle + " " + title + " " + href);
            if (isEpisode) {
                var seriesTitle = extractSeriesBaseTitle(title) || title;
                var key = seriesTitle.toLowerCase();
                if (seriesGroupIdx[key] === undefined) {
                    var entry = {
                        route: "my_video_plugin:tcitem:" + escape(href) + ":" + escape(seriesTitle) + ":" + escape(icon),
                        type: "directory",
                        title: seriesTitle,
                        icon: icon
                    };
                    seriesGroupIdx[key] = items.length;
                    items.push(entry);
                    count++;
                } else {
                    var existing = items[seriesGroupIdx[key]];
                    if (existing && (!existing.icon || existing.icon === Plugin.path + "icon.png") && icon !== Plugin.path + "icon.png") {
                        existing.icon = icon;
                    }
                }
            } else {
                items.push({
                    route: "my_video_plugin:tcitem:" + escape(href) + ":" + escape(title) + ":" + escape(icon),
                    type: "directory",
                    title: title,
                    icon: icon
                });
                count++;
            }
            if (count >= 36) break;
        }

        for (var i = 0; i < items.length; i++) {
            page.appendItem(items[i].route, items[i].type, { title: items[i].title, icon: items[i].icon });
        }

        if (count > 0 && typeof buildNextRouteFn === "function") {
            var nextInfo = buildNextRouteFn();
            if (nextInfo && nextInfo.route) {
                page.appendItem(nextInfo.route, "directory", { title: nextInfo.label || ">>> Next Page", icon: Plugin.path + "icon.png" });
            }
        }
        if (count === 0) {
            page.appendPassiveItem("label", null, { title: "No poster items found on this page" });
        }
    } catch (e) {
        page.error("TopCinema Error: " + e);
    }
    page.loading = false;
}

new page.Route("my_video_plugin:topcinema", function(page) {
    page.type = "directory";
    page.metadata.title = "Stream Hub 4 [TC] - TopCinema";
    applyTcGridStyle(page);
    var hubIcon = Plugin.path + "icon.png";
    page.appendItem("my_video_plugin:tcsearch:", "search", { title: "Search in TopCinema...", icon: hubIcon });
    var tcCats = [
        { title: "Latest / Home Feed", path: "/" },
        { title: "Arabic Movies", path: "/category/movies/%d8%a7%d9%81%d9%84%d8%a7%d9%85-%d8%b9%d8%b1%d8%a8%d9%8a/" },
        { title: "Foreign Movies", path: "/category/movies/%d8%a7%d9%81%d9%84%d8%a7%d9%85-%d8%a7%d8%ac%d9%86%d8%a8%d9%8a%d8%a9/" },
        { title: "Arabic Series", path: "/category/series/%d9%85%d8%b3%d9%84%d8%b3%d9%84%d8%a7%d8%aa-%d8%b9%d8%b1%d8%a8%d9%8a%d8%a9/" },
        { title: "Turkish Series", path: "/category/series/%d9%85%d8%b3%d9%84%d8%b3%d9%84%d8%a7%d8%aa-%d8%aa%d8%b1%d9%83%d9%8a%d8%a9/" },
        { title: "Foreign Series", path: "/category/series/%d9%85%d8%b3%d9%84%d8%b3%d9%84%d8%a7%d8%aa-%d8%a7%d8%ac%d9%86%d8%a8%d9%8a%d8%a9/" },
        { title: "Anime Movies", path: "/category/movies/%d8%a7%d9%81%d9%84%d8%a7%d9%85-%d8%a7%d9%86%d9%85%d9%8a/" },
        { title: "Anime & Cartoon Series", path: "/category/series/%d9%85%d8%b3%d9%84%d8%b3%d9%84%d8%a7%d8%aa-%d8%a7%d9%86%d9%85%d9%8a-%d9%88-%d9%83%d8%b1%d8%aa%d9%88%d9%86/" }
    ];
    for (var i = 0; i < tcCats.length; i++) {
        var c = tcCats[i];
        page.appendItem("my_video_plugin:tccat:" + escape(c.path) + ":1:" + escape(c.title), "directory", { title: c.title, icon: hubIcon });
    }
    page.loading = false;
});

new page.Route("my_video_plugin:tccat:(.*):(.*):(.*)", function(page, ePath, pNum, cTitle) {
    page.type = "directory";
    var p = unescape(ePath), n = parseInt(pNum, 10) || 1, t = unescape(cTitle);
    page.metadata.title = t + " - P" + n;
    var url = (p === "/") ? (n > 1 ? (TC_URL + "/page/" + n + "/") : (TC_URL + "/")) : (TC_URL + p + (n > 1 ? ("page/" + n + "/") : ""));
    var nextP = n + 1;
    loadTopCinemaItems(page, url, function() {
        return {
            route: "my_video_plugin:tccat:" + ePath + ":" + nextP + ":" + escape(t),
            label: ">>> Next Page (Page " + nextP + ")"
        };
    });
});

new page.Route("my_video_plugin:tcsearch:(.*)", function(page, q) {
    page.type = "directory";
    var query = q || "";
    page.metadata.title = "TC Search: " + query;
    loadTopCinemaItems(page, TC_URL + "/?s=" + encodeURIComponent(query) + "&paged=1", function() {
        return {
            route: "my_video_plugin:tcsp:" + escape(query) + ":2",
            label: ">>> Next Page (Page 2)"
        };
    });
});

new page.Route("my_video_plugin:tcsp:(.*):(.*)", function(page, eq, pNum) {
    page.type = "directory";
    var q = unescape(eq), n = parseInt(pNum, 10) || 1;
    page.metadata.title = "TC Search: " + q + " (P" + n + ")";
    var nextP = n + 1;
    loadTopCinemaItems(page, TC_URL + "/?s=" + encodeURIComponent(q) + "&paged=" + n, function() {
        return {
            route: "my_video_plugin:tcsp:" + eq + ":" + nextP,
            label: ">>> Next Page (Page " + nextP + ")"
        };
    });
});

new page.Route("my_video_plugin:tcitem:(.*):(.*):(.*)", function(page, eUrl, eTitle, eIcon) {
    page.type = "directory";
    var url = unescape(eUrl), title = unescape(eTitle), icon = unescape(eIcon) || (Plugin.path + "icon.png");
    page.metadata.title = title;
    applyTcGridStyle(page);
    try {
        var html = http.request(url, { headers: { 'User-Agent': UA, 'Referer': TC_URL + "/" } }).toString();
        var fetchedPoster = extractTcPoster(html);
        if ((!icon || icon === Plugin.path + "icon.png") && fetchedPoster) icon = fetchedPoster;

        var seriesPageUrl = null;
        if (/(?:%d8%a7%d9%84%d8%ad%d9%84%d9%82%d8%a9|الحلقة|episode)/i.test(url + " " + title)) {
            var sMatch = html.match(/href=["'](https?:\/\/topcinema\.guru\/(?:series|مسلسل)[^"'#?]*)["']/i);
            if (sMatch && sMatch[1] && !/(?:watch|feed|episode|الحلقة)/i.test(sMatch[1])) {
                seriesPageUrl = sMatch[1];
            }
        }

        var targetHtml = html;
        if (seriesPageUrl && seriesPageUrl !== url) {
            try {
                var sHtml = http.request(seriesPageUrl, { headers: { 'User-Agent': UA, 'Referer': url } }).toString();
                if (sHtml && sHtml.length > 1000) targetHtml = sHtml;
            } catch (eSer) {}
        }

        var epRe = /href=["'](https?:\/\/topcinema\.guru\/[^"'#?]+)["']/gi;
        var seen = {}, eps = [];
        var em;
        while ((em = epRe.exec(targetHtml)) !== null) {
            var epUrl = em[1];
            if (!epUrl || seen[epUrl]) continue;
            if (/(?:watch|feed|login|register|category|tag|actor|genre|year|page|wp-|feed)/i.test(epUrl)) continue;
            if (!/(?:%d8%a7%d9%84%d8%ad%d9%84%d9%82%d8%a9|الحلقة|episode|ep)[\-_\d%]/i.test(epUrl)) continue;

            seen[epUrl] = true;
            var epTitle = cleanTcTitle("", epUrl);
            if (!epTitle || /^(watch|feed|login|home|search)$/i.test(epTitle)) continue;

            var numMatch = epTitle.match(/(?:الحلقة|حلقة|episode|ep)\s*(\d+)/i) || decodeURIComponent(epUrl).match(/(?:الحلقة|حلقة|episode|ep)[\s\-_]*(\d+)/i);
            var epNum = numMatch ? parseInt(numMatch[1], 10) : 999999;
            eps.push({ url: epUrl, title: epTitle, num: epNum });
        }

        eps.sort(function(a, b) {
            if (a.num !== b.num) return a.num - b.num;
            return a.title.localeCompare(b.title);
        });

        for (var i = 0; i < eps.length; i++) {
            page.appendItem("my_video_plugin:tcplay:" + escape(eps[i].url) + ":" + escape(eps[i].title), "video", { title: eps[i].title, icon: icon });
        }
        if (eps.length === 0) {
            page.appendItem("my_video_plugin:tcplay:" + escape(url) + ":" + escape(title), "video", { title: "Play: " + title, icon: icon });
        }
    } catch (e) {
        page.error("TC Item Error: " + e);
    }
    page.loading = false;
});

new page.Route("my_video_plugin:tcplay:(.*):(.*)", function(page, eUrl, eTitle) {
    page.type = "video";
    var url = unescape(eUrl), title = unescape(eTitle);
    try {
        var html = http.request(url, { headers: { "User-Agent": UA, "Referer": TC_URL + "/" } }).toString();
        var watchUrlMatch = html.match(/href=["'](https?:\/\/topcinema\.guru\/[^"']+\/\/watch)["']/i);
        if (watchUrlMatch && watchUrlMatch[1]) {
            try { html += "\n" + http.request(watchUrlMatch[1], { headers: { "User-Agent": UA, "Referer": url } }).toString(); } catch (eW) {}
        }
        var servers = [], seenSrv = {};
        var srvRe = /data-watch=["']([^"']+)["']/gi, sm;
        while ((sm = srvRe.exec(html)) !== null) {
            var sUrl = sm[1].trim();
            if (sUrl.indexOf("//") === 0) sUrl = "https:" + sUrl;
            if (!seenSrv[sUrl] && !/ok\.ru|multiup\.to/i.test(sUrl)) {
                seenSrv[sUrl] = true;
                var score = 50;
                if (/mp4plus|anafast/i.test(sUrl)) score += 70;
                else if (/vidmoly|streamhls|voe|dsvplay|aflam/i.test(sUrl)) score += 35;
                else if (/vroba/i.test(sUrl)) score += 15;
                else if (/mixdrop|vidara|upzur|hgcloud|bysejikuar/i.test(sUrl)) score += 10;
                servers.push({ url: sUrl, score: score });
            }
        }
        servers.sort(function(a, b) { return b.score - a.score; });

        var mp4List = [], cdnzList = [], hlsList = [], seenCand = {};
        function pushCand(u, ref, targetArr) {
            if (!u) return;
            var cu = u.replace(/\\\//g, "/").replace(/&amp;/g, "&").trim();
            if (cu.indexOf("//") === 0) cu = "https:" + cu;
            if (cu.indexOf("http") !== 0) return;
            if (/multiup\.to|\/download\/|\.(?:jpg|jpeg|png|gif|webp|css|js|html|php)(\?|$)/i.test(cu)) return;
            if (cu.indexOf(".m3u8") !== -1) cu = pickPs3QualityFromPlaylist(cu, ref || url);
            if (!seenCand[cu]) {
                seenCand[cu] = true;
                targetArr.push({ url: cu, ref: ref || url });
            }
        }

        for (var i = 0; i < servers.length; i++) {
            var srv = servers[i].url;
            try {
                var eHtml = http.request(srv, { headers: { "User-Agent": UA, "Referer": url } }).toString();
                var unpacked = (typeof unpackPacker === "function") ? unpackPacker(eHtml) : eHtml;
                var blob = unpacked + "\n" + eHtml;
                var mp4All = blob.match(/https?:\/\/[^"'\s\\]+\.mp4[^"'\s\\]*/gi) || [];
                var cdnzAll = blob.match(/https?:\/\/[^"'\s\\]*cdnz\.quest[^"'\s\\]*/gi) || [];
                var m3u8All = blob.match(/https?:\/\/[^"'\s\\]+\.m3u8[^"'\s\\]*/gi) || [];
                for (var a = 0; a < mp4All.length; a++) pushCand(mp4All[a], srv, mp4List);
                for (var z = 0; z < cdnzAll.length; z++) {
                    if (cdnzAll[z].indexOf(".m3u8") !== -1) pushCand(cdnzAll[z], srv, hlsList);
                    else pushCand(cdnzAll[z], srv, cdnzList);
                }
                for (var b = 0; b < m3u8All.length; b++) pushCand(m3u8All[b], srv, hlsList);
            } catch (eS) {}
        }
        var dirMp4 = html.match(/https?:\/\/[^"'\s\\]+\.mp4[^"'\s\\]*/gi) || [];
        var dirCdnz = html.match(/https?:\/\/[^"'\s\\]*cdnz\.quest[^"'\s\\]*/gi) || [];
        var dirM3u8 = html.match(/https?:\/\/[^"'\s\\]+\.m3u8[^"'\s\\]*/gi) || [];
        for (var d1 = 0; d1 < dirMp4.length; d1++) pushCand(dirMp4[d1], url, mp4List);
        for (var d3 = 0; d3 < dirCdnz.length; d3++) {
            if (dirCdnz[d3].indexOf(".m3u8") !== -1) pushCand(dirCdnz[d3], url, hlsList);
            else pushCand(dirCdnz[d3], url, cdnzList);
        }
        for (var d2 = 0; d2 < dirM3u8.length; d2++) pushCand(dirM3u8[d2], url, hlsList);

        var candidates = mp4List.concat(cdnzList).concat(hlsList);
        if (candidates.length > 0) {
            var chosen = candidates[0];
            var srcList = [];
            for (var c = 0; c < candidates.length && c < 6; c++) {
                var cMime = candidates[c].url.indexOf(".m3u8") !== -1 ? "application/vnd.apple.mpegurl" : "video/mp4";
                srcList.push({ url: candidates[c].url, mimetype: cMime });
            }
            page.source = "videoparams:" + JSON.stringify({
                title: title, no_fs_scan: true, canonicalUrl: chosen.url,
                sources: srcList, headers: { "User-Agent": UA, "Referer": chosen.ref }
            });
        } else {
            page.error("No compatible PS3 stream found.");
        }
    } catch (e) {
        page.error("TC Play Error: " + e);
    }
});
