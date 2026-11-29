import { getPreviewFromContent } from "link-preview-js";
import { NextApiRequest, NextApiResponse } from "next";
import { assertSafeHttpUrl, UnsafeUrlError } from "../../../functions/safeUrl";

const MAX_URL_LENGTH = 2048;
const MAX_REDIRECTS = 3;
const MAX_HTML_BYTES = 1024 * 1024;
const TIMEOUT_MS = 3000;

async function readBody(response: Response): Promise<string> {
    const declaredLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(declaredLength) && declaredLength > MAX_HTML_BYTES) {
        throw new Error("Response too large");
    }

    const reader = response.body?.getReader();
    if (!reader) return "";

    const chunks: Uint8Array[] = [];
    let total = 0;

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        total += value.byteLength;
        if (total > MAX_HTML_BYTES) {
            await reader.cancel();
            throw new Error("Response too large");
        }

        chunks.push(value);
    }

    return new TextDecoder().decode(Buffer.concat(chunks));
}

async function fetchPreviewDocument(startUrl: string) {
    let currentUrl = startUrl;

    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
        const url = await assertSafeHttpUrl(currentUrl);

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

        try {
            const response = await fetch(url, {
                redirect: "manual",
                signal: controller.signal,
                headers: {
                    "user-agent": "FilmFrontBot/1.0 (+https://filmfront.vercel.app)",
                    accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
                    "accept-language": "en-US",
                },
            });

            if (response.status >= 300 && response.status < 400) {
                const location = response.headers.get("location");
                if (!location) {
                    throw new Error("Redirect without a location");
                }

                currentUrl = new URL(location, url).toString();
                continue;
            }

            if (!response.ok) {
                throw new Error("Upstream request failed");
            }

            const contentType = response.headers.get("content-type") ?? "";
            if (!/^(text\/html|application\/xhtml\+xml)/i.test(contentType)) {
                throw new Error("Unsupported content type");
            }

            const data = await readBody(response);
            const headers: Record<string, string> = {};
            response.headers.forEach((headerValue, headerName) => {
                headers[headerName] = headerValue;
            });

            return { url: url.toString(), data, headers, status: response.status };
        } finally {
            clearTimeout(timer);
        }
    }

    throw new Error("Too many redirects");
}

export default async function LinkPreview(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        res.status(405).json({ message: "Method not allowed" });
        return;
    }

    const raw = Array.isArray(req.query.link) ? req.query.link[0] : req.query.link;
    if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX_URL_LENGTH) {
        res.status(400).json({ message: "Invalid link" });
        return;
    }

    try {
        const document = await fetchPreviewDocument(raw);
        const data = await getPreviewFromContent(document, { imagesPropertyType: "og" });
        res.status(200).json(data);
    } catch (error) {
        // Do not echo upstream/internal details back to the caller.
        if (error instanceof UnsafeUrlError) {
            res.status(400).json({ message: "Link is not allowed" });
            return;
        }

        res.status(502).json({ message: "Could not load link preview" });
    }
}
