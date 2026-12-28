
export default async function handler(req, res) {
    try {
        const response = await fetch(
            "https://myinstants-api.page.gd/detail?id=vine-boom-sound-70972",
            {
                headers: {
                    "User-Agent": "Mozilla/5.0",
                    "Accept": "application/json"
                }
            }
        );

        const body = await response.text();

        return res.status(200).json({
            upstreamStatus: response.status,
            contentType: response.headers.get("content-type"),
            responsePreview: body.substring(0, 1000)
        });

    } catch (error) {
        return res.status(500).json({
            error: error.message
        });
    }
}
