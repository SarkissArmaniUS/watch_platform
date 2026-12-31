"use client";

import { useState } from "react";
import { texts } from "@/brands";
import { answerRequest, MAX_REQUEST } from "@/lib/requests";
import { useWatch } from "@/lib/store";
import { Findings } from "./Findings";
import { Button, fieldClass, ResultMark } from "./ui";

export function RequestBox() {
  const { product, build, requests, choose, setRequests } = useWatch();
  const [text, setText] = useState("");
  const [asked, setAsked] = useState("");
  // Answered again on every change of the watch, so an old answer never stays on screen.
  const answers = asked ? answerRequest(product, build, asked) : [];

  return (
    <section className="mt-8 border-t border-ink/15 pt-6">
      <h2 className="font-semibold">{texts.requestTitle}</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">{texts.requestHint}</p>
      <form
        className="mt-3"
        onSubmit={(event) => {
          event.preventDefault();
          setAsked(text.trim());
        }}
      >
        <label className="text-sm font-medium">
          {texts.requestLabel}
          <textarea
            rows={2}
            maxLength={MAX_REQUEST}
            value={text}
            onChange={(event) => setText(event.target.value)}
            className={`${fieldClass} font-normal`}
          />
        </label>
        <Button type="submit" className="mt-3" disabled={!text.trim()}>
          {texts.requestButton}
        </Button>
      </form>
      <ul aria-live="polite" className="mt-4 space-y-5">
        {answers.map((answer, index) => {
          const applied = Object.entries(answer.changes).every(([part, option]) => build[part] === option);
          return (
            <li key={index} className="text-sm">
              <p className="break-words text-muted">“{answer.text}”</p>
              <p className="mt-1 flex items-center gap-2 font-medium">
                <ResultMark result={answer.answer} />
                {texts.answer[answer.answer]}
              </p>
              {answer.check ? (
                <div className="mt-2 space-y-3">
                  {answer.answer !== "possible" && (
                    <Findings product={product} build={{ ...build, ...answer.changes }} check={answer.check} />
                  )}
                  {applied ? (
                    <p className="text-muted">{texts.requestApplied}</p>
                  ) : (
                    answer.answer !== "impossible" && (
                      <Button onClick={() => choose(answer.changes, Object.keys(answer.changes)[0])}>{texts.requestApply}</Button>
                    )
                  )}
                </div>
              ) : (
                <div className="mt-2">
                  <p className="leading-relaxed">{texts.requestUnknown}</p>
                  {!requests.includes(answer.text) && (
                    <Button className="mt-2" onClick={() => setRequests([...requests, answer.text])}>
                      {texts.requestKeep}
                    </Button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {requests.length > 0 && (
        <div className="mt-5 rounded-xl bg-page/60 p-4 text-sm">
          <h3 className="font-medium">{texts.requestKept}</h3>
          <ul className="mt-1">
            {requests.map((request) => (
              <li key={request} className="flex items-center justify-between gap-4">
                <span className="min-w-0 break-words">{request}</span>
                <Button
                  kind="text"
                  aria-label={`${texts.requestRemove}: ${request}`}
                  onClick={() => setRequests(requests.filter((r) => r !== request))}
                >
                  {texts.requestRemove}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
