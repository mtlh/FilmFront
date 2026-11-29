import { NextApiRequest, NextApiResponse } from "next";
import { requireMutation, stringParam } from "../../functions/apiAuth";

export default async function SaveNickname(req: NextApiRequest, res: NextApiResponse<any>) {
    const auth = await requireMutation(req, res);
    if (!auth) return;

    const nickname = stringParam(req.query.nickname, 32);

    if (!nickname) {
        res.status(400).json({ message: "Invalid nickname" });
        return;
    }

    const { error } = await auth.supabase
        .from("user_nicknames")
        .update({ nickname: nickname })
        .eq("userid", auth.userId);

    if (error) {
        console.error("SaveNickname failed", error.message);
        res.status(500).json({ message: "Failed to save nickname" });
        return;
    }

    res.status(200).json({ message: "Complete" });
}
