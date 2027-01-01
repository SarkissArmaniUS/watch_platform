"use client";

import { useRef, useState, type FormEvent } from "react";
import { texts } from "@/brands";
import { Button, fieldClass, Icon } from "./ui";

export function SendDialog({ disabled, onSend }: { disabled: boolean; onSend: (customer: { name: string; email: string }) => string | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(onSend({ name: String(data.get("name")), email: String(data.get("email")) }));
  }

  return (
    <>
      <Button kind="main" disabled={disabled} onClick={() => dialog.current?.showModal()}>
        {texts.send} <Icon name="arrow" />
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="send-title"
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-panel p-6 text-ink backdrop:bg-ink/50"
      >
        <form onSubmit={submit}>
          <h2 id="send-title" className="text-2xl font-semibold tracking-tight">
            {texts.sendTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{texts.sendHint}</p>
          <label className="mt-4 block text-sm font-medium">
            {texts.name}
            <input name="name" required maxLength={80} autoComplete="name" className={`${fieldClass} font-normal`} />
          </label>
          <label className="mt-4 block text-sm font-medium">
            {texts.email}
            <input name="email" type="email" required maxLength={200} autoComplete="email" className={`${fieldClass} font-normal`} />
          </label>
          {error && (
            <p role="alert" className="mt-3 text-sm text-[#b3261e]">
              {error}
            </p>
          )}
          <div className="mt-6 flex items-center gap-5">
            <Button kind="main" type="submit">
              {texts.send}
            </Button>
            <Button kind="text" onClick={() => dialog.current?.close()}>
              {texts.cancel}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
