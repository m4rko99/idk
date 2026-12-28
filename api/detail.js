
export default async function handler(req, res) {
    try {
        const id = req.query.id;

        if (!id) {
            return res.status(400).json({ error: "Missing sound ID" });
        }

        const response = await fetch(
            "https://myinstants-api.page.gd/detail?id=" +
            encodeURIComponent(id)
        );

        if (!response.ok) {
            return res.status(502).json({ error: "MyInstants API unavailable" });
        }

        const data = await response.json();

        if (data.status !== "200" || !data.data?.mp3) {
            return res.status(404).json({ error: "Sound not found" });
        }

        return res.status(200).json({
            id: data.data.id,
            title: data.data.title,
            mp3: data.data.mp3
        });

    } catch (error) {
        return res.status(500).json({
            error: error.message
        });
    }
}
