
export default async function handler(req, res) {
    try {
        let target = req.query.path;

        if (Array.isArray(target)) {
            target = target.join("/");
        }

        if (typeof target !== "string" || !target) {
            return res.status(400).send("Missing sound URL");
        }

        // Fix URL paths that lost a slash
        target = target.replace(/^https:\//i, "https://");

        const pageURL = new URL(target);

        // Only allow MyInstants pages
        if (
            pageURL.protocol !== "https:" ||
            !["myinstants.com", "www.myinstants.com"].includes(pageURL.hostname)
        ) {
            return res.status(403).send("Invalid MyInstants URL");
        }

        const response = await fetch(pageURL.href, {
            headers: {
                "User-Agent": "Mozilla/5.0"
            },
            signal: AbortSignal.timeout(12000)
        });

        if (!response.ok) {
            return res.status(502).send("Could not load MyInstants page");
        }

        const html = await response.text();

        // Find the sound file
        const patterns = [
            /<audio\b[^>]*\bsrc=["']([^"']+)["']/i,
            /<source\b[^>]*\bsrc=["']([^"']+)["']/i,
            /<audio\b[\s\S]*?<source\b[^>]*\bsrc=["']([^"']+)["']/i
        ];

        let soundURL = null;

        for (const pattern of patterns) {
            const match = html.match(pattern);
            if (match) {
                soundURL = match[1];
                break;
            }
        }

        if (!soundURL) {
            return res.status(404).send("Sound not found on MyInstants");
        }

        soundURL = soundURL
            .replace(/&amp;/g, "&")
            .replace(/&#x2F;/g, "/");

        const audioURL = new URL(soundURL, pageURL);

        if (
            audioURL.protocol !== "https:" ||
            !["myinstants.com", "www.myinstants.com"].includes(audioURL.hostname)
        ) {
            return res.status(403).send("Invalid audio source");
        }

        const safeURL = audioURL.href.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");

        return res.status(200).send(`<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#000000">
<title></title>
<style>
* {
    margin: 0;
    padding: 0;
}
html, body {
    width: 100%;
    height: 100%;
    background: #000;
    overflow: hidden;
    cursor: pointer;
}
</style>
</head>
<body>
<audio id="sound" preload="auto" playsinline>
    <source src="${safeURL}">
</audio>
<script>
const sound = document.getElementById("sound");

document.addEventListener("pointerdown", () => {
    sound.currentTime = 0;
    sound.play().catch(() => {});
});
</script>
</body>
</html>`);

    } catch (error) {
        return res.status(500).send("Something went wrong: " + error.message);
    }
}
