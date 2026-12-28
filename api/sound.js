
export default async function handler(req, res) {
    try {
        const path = req.url.split("?")[0];

        const match = path.match(
            /^\/(www\.myinstants\.com\/.*)$/
        );

        if (!match) {
            return res.status(404).send("Sound URL missing");
        }

        const target = new URL("https://" + match[1]);

        if (target.hostname !== "www.myinstants.com") {
            return res.status(403).send("Invalid URL");
        }

        const response = await fetch(target.href, {
            headers: {
                "User-Agent": "Mozilla/5.0"
            }
        });

        if (!response.ok) {
            return res.status(502).send("MyInstants returned an error");
        }

        const html = await response.text();

        const audioMatch =
            html.match(/<audio[^>]*src=["']([^"']+)["']/i) ||
            html.match(/<source[^>]*src=["']([^"']+)["']/i) ||
            html.match(/play\(["']([^"']+\.mp3[^"']*)["']/i);

        if (!audioMatch) {
            return res.status(404).send("Audio file not found");
        }

        const audioURL = new URL(
            audioMatch[1].replace(/&amp;/g, "&"),
            target
        );

        if (
            audioURL.protocol !== "https:" ||
            !audioURL.hostname.endsWith("myinstants.com")
        ) {
            return res.status(403).send("Invalid audio source");
        }

        res.setHeader("Content-Type", "text/html; charset=utf-8");

        res.send(`<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#000000">
<style>
* { margin: 0; padding: 0; }
html, body {
    width: 100%;
    height: 100%;
    background: black;
    overflow: hidden;
}
</style>
</head>
<body>
<audio id="sound" preload="auto">
    <source src="${audioURL.href.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}">
</audio>
<script>
document.addEventListener("pointerdown", () => {
    const sound = document.getElementById("sound");
    sound.currentTime = 0;
    sound.play().catch(() => {});
});
</script>
</body>
</html>`);

    } catch (error) {
        res.status(500).send(error.message);
    }
}
