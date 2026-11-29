import { NextApiRequest, NextApiResponse } from "next";
import { requireMutation } from "../../functions/apiAuth";

export default async function UpsertNickname(req: NextApiRequest, res: NextApiResponse<any>) {
    const auth = await requireMutation(req, res);
    if (!auth) return;

    const { data, error } = await auth.supabase.from("user_nicknames").select("nickname").eq("userid", auth.userId);

    if (error) {
        console.error("UpsertNickname lookup failed", error.message);
        res.status(500).json({ message: "Failed to load profile" });
        return;
    }

    if (!data || data.length === 0) {
        const { error: insertError } = await auth.supabase
            .from("user_nicknames")
            .upsert({ userid: auth.userId, nickname: "Username", avatar: 1 }, { onConflict: "userid", ignoreDuplicates: true });

        if (insertError) {
            console.error("UpsertNickname insert failed", insertError.message);
            res.status(500).json({ message: "Failed to create profile" });
            return;
        }
    }

    res.status(200).json({ message: "Complete" });
}
