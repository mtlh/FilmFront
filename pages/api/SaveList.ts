import { NextApiRequest, NextApiResponse } from "next";
import { boundedParam, isHttpUrl, requireMutation, stringParam } from "../../functions/apiAuth";

export default async function SaveList(req: NextApiRequest, res: NextApiResponse<any>) {
    const auth = await requireMutation(req, res);
    if (!auth) return;

    const listid = stringParam(req.query.listid, 64);
    const title = stringParam(req.query.title, 100);
    const summary = stringParam(req.query.summary, 2000) ?? "";
    const items = boundedParam(req.query.items, 100_000);
    const item_imgs = boundedParam(req.query.item_imgs, 100_000);

    if (!listid || !title || items === null || item_imgs === null) {
        res.status(400).json({ message: "Invalid list payload" });
        return;
    }

    const datecreated = new Date().toLocaleTimeString("en-GB") + " " + new Date().toLocaleDateString();
    let list_img = "https://eu.ui-avatars.com/api/?name=" + encodeURIComponent(title);

    if (item_imgs) {
        const firstImage = item_imgs.split("$%$")[0];
        if (isHttpUrl(firstImage)) {
            list_img = firstImage;
        }
    }

    const { data, error } = await auth.supabase
        .from("listcontent")
        .update({ name: title, created: datecreated, summary: summary, list_img: list_img, item_names: items, item_imgs: item_imgs })
        .eq("listid", listid)
        .eq("userid", auth.userId)
        .select("listid");

    if (error) {
        console.error("SaveList failed", error.message);
        res.status(500).json({ message: "Failed to save list" });
        return;
    }

    if (!data || data.length === 0) {
        res.status(404).json({ message: "List not found" });
        return;
    }

    res.status(200).json({ message: "Saved list!" });
}
