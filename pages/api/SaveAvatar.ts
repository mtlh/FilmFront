import { NextApiRequest, NextApiResponse } from "next";
import { requireMutation } from "../../functions/apiAuth";

const AVATARS = 12;

export default async function SaveAvatar(req: NextApiRequest, res: NextApiResponse<any>) {
    const auth = await requireMutation(req, res);
    if (!auth) return;

    const raw = Array.isArray(req.query.user_avatar) ? req.query.user_avatar[0] : req.query.user_avatar;
    const avatar = Number(raw);
    if (!Number.isInteger(avatar) || avatar < 1 || avatar > AVATARS) {
        res.status(400).json({ message: "Invalid avatar" });
        return;
    }

    const { data, error } = await auth.supabase
        .from("user_nicknames")
        .update({ avatar: avatar })
        .eq("userid", auth.userId)
        .select("userid");

    if (error) {
        console.error("SaveAvatar failed", error.message);
        res.status(500).json({ message: "Failed to save avatar" });
        return;
    }

    if (!data || data.length === 0) {
        res.status(404).json({ message: "Profile not found" });
        return;
    }

    res.status(200).json({ message: "Complete" });
}
