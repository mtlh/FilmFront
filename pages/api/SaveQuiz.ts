import { NextApiRequest, NextApiResponse } from "next";
import { requireMutation, stringParam } from "../../functions/apiAuth";

export default async function SaveQuiz(req: NextApiRequest, res: NextApiResponse<any>) {
    const auth = await requireMutation(req, res);
    if (!auth) return;

    const quizid = stringParam(req.query.quizid, 64);
    const title = stringParam(req.query.title, 100);
    const summary = stringParam(req.query.summary, 2000) ?? "";

    if (!quizid || !title) {
        res.status(400).json({ message: "Invalid quiz payload" });
        return;
    }

    const datecreated = new Date().toLocaleTimeString("en-GB") + " " + new Date().toLocaleDateString();
    const { data, error } = await auth.supabase
        .from("quizcontent")
        .update({ quizcontent: { quizname: title, created: datecreated, quizid: quizid, summary: summary } })
        .eq("quizid", quizid)
        .eq("userid", auth.userId)
        .select("quizid");

    if (error) {
        console.error("SaveQuiz failed", error.message);
        res.status(500).json({ message: "Failed to save quiz" });
        return;
    }

    if (!data || data.length === 0) {
        res.status(404).json({ message: "Quiz not found" });
        return;
    }

    res.status(200).json({ message: "Saved quiz!" });
}
