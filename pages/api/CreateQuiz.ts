import { randomInt } from "node:crypto";
import { NextApiRequest, NextApiResponse } from "next";
import { requireMutation } from "../../functions/apiAuth";

export default async function CreateQuiz(req: NextApiRequest, res: NextApiResponse<any>) {
    const auth = await requireMutation(req, res);
    if (!auth) return;

    const quizid = makeid(12);
    const datecreated = new Date().toLocaleTimeString("en-GB") + " " + new Date().toLocaleDateString();
    const { error } = await auth.supabase.from("quizcontent").insert({
        userid: auth.userId,
        quizid: quizid,
        quizcontent: {
            quizname: "myQuiz",
            created: datecreated,
            quizid: quizid,
            summary: "This is a template summary, please click view list below to edit this...",
        },
    });

    if (error) {
        console.error("CreateQuiz failed", error.message);
        res.status(500).json({ message: "Failed to create quiz" });
        return;
    }

    res.status(200).json({ quizid: quizid });
}

function makeid(length: number) {
    let result = "";
    for (let i = 0; i < length; i++) {
        result += randomInt(0, 10).toString();
    }
    return result;
}
