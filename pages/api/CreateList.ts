import { randomInt } from "node:crypto";
import { NextApiRequest, NextApiResponse } from "next";
import { requireMutation } from "../../functions/apiAuth";

export default async function CreateList(req: NextApiRequest, res: NextApiResponse<any>) {
    const auth = await requireMutation(req, res);
    if (!auth) return;

    const listid = makeid(12);
    const datecreated = new Date().toLocaleDateString("en-GB");
    const { error } = await auth.supabase.from("listcontent").insert({
        userid: auth.userId,
        listid: listid,
        name: "myList",
        summary: "This is a template summary, please click view list below to edit this...",
        item_names: "",
        item_imgs: "",
        created: datecreated,
        list_img: "https://eu.ui-avatars.com/api/?name=myList",
    });

    if (error) {
        console.error("CreateList failed", error.message);
        res.status(500).json({ message: "Failed to create list" });
        return;
    }

    res.status(200).json({ listid: listid });
}

function makeid(length: number) {
    let result = "";
    for (let i = 0; i < length; i++) {
        result += randomInt(0, 10).toString();
    }
    return result;
}
