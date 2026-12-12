// The medicine picker on a prescription line (medicines.md 14): type to filter, then pick from a list that shows
// trade name, strength, form and group. A combobox, so arrows, Enter and screen readers work.
import type { Medicine } from "@pedo/shared";
import { useId, useState, type KeyboardEvent } from "react";
import { useMedicineOptions } from "../../hooks/use-staff.ts";
import { useLang } from "../../i18n/i18n.ts";

function Options({
  id,
  list,
  active,
  optionId,
  onHover,
  onPick,
}: {
  id: string;
  list: Medicine[];
  active: number;
  optionId: (i: number) => string;
  onHover: (i: number) => void;
  onPick: (m: Medicine) => void;
}) {
  const { t } = useLang();
  return (
    <ul id={id} role="listbox" aria-label={t("doc.pickMedicine")} className="grid max-h-72 gap-1 overflow-y-auto">
      {list.map((m, i) => (
        <li
          key={m.id}
          id={optionId(i)}
          role="option"
          aria-selected={i === active}
          onClick={() => onPick(m)}
          onMouseEnter={() => onHover(i)}
          className={`grid min-h-11 cursor-pointer gap-0.5 rounded-card px-3 py-2 ${i === active ? "bg-surface-sunken" : ""}`}
        >
          <bdi dir="ltr">
            <span className="font-bold">{m.tradeName}</span> <span className="text-text-muted">{m.strength}</span>
          </bdi>
          <span className="text-sm text-text-muted">
            {m.form ? t(`med.form.${m.form}`) : ""} · {m.group}
            {m.nameAr ? <span dir="rtl"> · {m.nameAr}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function MedicinePicker({ onPick }: { onPick: (m: Medicine) => void }) {
  const { t } = useLang();
  const id = useId();
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);
  const options = useMedicineOptions(text);
  const list = options.data?.medicines ?? [];
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (list.length ? (i + step + list.length) % list.length : 0));
    } else if (e.key === "Enter" && list[active]) {
      e.preventDefault();
      onPick(list[active]);
    }
  };
  const optionId = (i: number) => `${id}-opt-${i}`;
  return (
    <div className="grid gap-2">
      <label htmlFor={`${id}-input`} className="font-bold">
        {t("doc.pickMedicine")}
      </label>
      <input
        id={`${id}-input`}
        type="search"
        role="combobox"
        aria-expanded={list.length > 0}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={list[active] ? optionId(active) : undefined}
        autoComplete="off"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setActive(0);
        }}
        onKeyDown={onKey}
        className="min-h-12 w-full min-w-0 rounded-control border-2 border-border bg-surface px-4 text-lg"
      />
      <Options id={`${id}-list`} list={list} active={active} optionId={optionId} onHover={setActive} onPick={onPick} />
      {options.data && list.length === 0 ? <p className="text-sm text-text-muted">{t("rx.noMatch")}</p> : null}
    </div>
  );
}
