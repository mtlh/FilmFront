import { NextApiRequest, NextApiResponse } from "next";
import { requireUser } from "../../functions/apiAuth";

export default async function GetUserList(req: NextApiRequest, res: NextApiResponse<any>) {
    const auth = await requireUser(req, res);
    if (!auth) return;

    const { data, error } = await auth.supabase.from("listcontent").select("listid, listcontent").eq("userid", auth.userId);

    if (error) {
        console.error("GetUserList failed", error.message);
        res.status(500).json({ message: "Failed to load lists" });
        return;
    }

    res.status(200).json({ listid: data });
}
