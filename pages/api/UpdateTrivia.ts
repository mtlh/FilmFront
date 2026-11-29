import { NextApiRequest, NextApiResponse } from "next";
import { requireMutation } from "../../functions/apiAuth";

const MAX_HISTORY = 1000;
const MAX_ANSWER_LENGTH = 4000;

function isAnswer(value: unknown): value is { correct: boolean } {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return false;

    const answer = value as { correct?: unknown };
    return typeof answer.correct === "boolean";
}

export default async function UpdateTrivia(req: NextApiRequest, res: NextApiResponse<any>) {
    const auth = await requireMutation(req, res);
    if (!auth) return;

    const rawAnswer = Array.isArray(req.query.answer) ? req.query.answer[0] : req.query.answer;
    if (typeof rawAnswer !== "string" || rawAnswer.length > MAX_ANSWER_LENGTH) {
        res.status(400).json({ message: "Invalid trivia answer" });
        return;
    }

    let answer: unknown;
    try {
        answer = JSON.parse(rawAnswer);
    } catch {
        res.status(400).json({ message: "Invalid trivia answer" });
        return;
    }

    if (!isAnswer(answer)) {
        res.status(400).json({ message: "Invalid trivia answer" });
        return;
    }

    const { data, error } = await auth.supabase
        .from("trivia_scores")
        .select("history")
        .eq("userid", auth.userId)
        .limit(1);

    if (error) {
        console.error("UpdateTrivia lookup failed", error.message);
        res.status(500).json({ message: "Failed to load trivia history" });
        return;
    }

    let history: unknown[] = [];
    const stored = data?.[0]?.history;
    if (Array.isArray(stored)) {
        history = stored;
    }

    // Keep a single row bounded instead of letting it grow without limit.
    if (history.length >= MAX_HISTORY) {
        history = history.slice(history.length - (MAX_HISTORY - 1));
    }
    history.push(answer);

    let correct = 0;
    let total = 0;
    for (const entry of history) {
        let parsed: unknown = entry;
        if (typeof entry === "string") {
            try {
                parsed = JSON.parse(entry);
            } catch {
                continue;
            }
        }
        if (!isAnswer(parsed)) continue;

        total += 1;
        if (parsed.correct) {
            correct += 1;
        }
    }

    const overall_percent = total > 0 ? (correct / total) * 100 : 0;

    const { error: saveError } = await auth.supabase
        .from("trivia_scores")
        .upsert({ userid: auth.userId, history: history, overall_percent: overall_percent }, { onConflict: "userid" });

    if (saveError) {
        console.error("UpdateTrivia save failed", saveError.message);
        res.status(500).json({ message: "Failed to save trivia history" });
        return;
    }

    res.status(200).json({ message: "Updated trivia.", total: total, correct: correct });
}
