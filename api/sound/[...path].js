
export default async function handler(req, res) {
    try {
        const parts = req.query.path;
        const path = Array.isArray(parts) ? parts.join("/") : parts;

        if (
            !path ||
            !/^www\.myinstants\.com\/(en\/)?instant\/[a-zA-Z0-9_-]+\/?$/.test(path)
        ) {
            return res.status(400).send("Invalid MyInstants URL");
        }

        const pageURL = "https://" + path;

        const response = await fetch(pageURL, {
            headers: {
                "User-Agent": "Mozilla/5.0"
            }
        });

        if (!response.ok) {
            return res.status(502).send("Could not load sound page");
        }

        const html = await response.text();

        const patterns = [
            /https?:\\?\/\\?\/www\.myinstants\.com\\?\/media\\?\/sounds\\?\/([^"'\\\s]+)/i,
            /\/media\/sounds\/([^"'\\\s]+\.mp3)/i,
            /["']([^"']+\.mp3(?:\?[^"']*)?)["']/i
        ];

        let audioPath;

        for (const pattern of patterns) {
            const match = html.match(pattern);
            if (match) {
                audioPath = match[1];
                break;
            }
        }

        if (!audioPath) {
            return res.status(404).send("Could not find audio file");
        }

        const audioURL = audioPath.startsWith("http")
            ? audioPath
            : "https://www.myinstants.com/media/sounds/" + audioPath;

        const parsed = new URL(audioURL);

        if (parsed.hostname !== "www.myinstants.com") {
            return res.status(403).send("Invalid audio host");
        }

        res.setHeader("Content-Type", "text/html; charset=utf-8");

        res.send(`<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#000">
<style>
* { margin: 0; padding: 0; }
html, body {
    width: 100%;
    height: 100%;
    background: #000;
    overflow: hidden;
}
</style>
</head>
<body>
<audio id="sound" preload="auto">
<source src="${parsed.href.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}">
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
        res.status(500).send("Error: " + error.message);
    }
}
