"use client";

import { ArrowDownRight } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

type Tab = { id: string; title: string; panel: ReactNode };
type Group = { id: string; label: string; tabs: Tab[] };

export function RecommendationTabs({ groups }: { groups: Group[] }) {
  const [group, setGroup] = useState(0);
  // Цели у обеих групп идут в одном порядке, поэтому при смене пола выбранная цель сохраняется.
  const [active, setActive] = useState(0);
  const { tabs } = groups[group];
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function handleKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowUp":
      case "ArrowLeft":
        next = (index - 1 + tabs.length) % tabs.length;
        break;
      case "ArrowDown":
      case "ArrowRight":
        next = (index + 1) % tabs.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = tabs.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    setActive(next);
    buttons.current[next]?.focus();
  }

  return (<>
    <div className="chips recommendation-audience" role="group" aria-label="Для кого комплекс">
      {groups.map(({ id, label }, index) => (
        <button key={id} className="chip" type="button" aria-pressed={index === group} onClick={() => setGroup(index)}>{label}</button>
      ))}
    </div>
    <div className="recommendation-layout">
      <div className="recommendation-tablist" role="tablist" aria-label="Цель комплекса" aria-orientation="vertical">
        {tabs.map(({ id, title }, index) => (
          <button
            key={id}
            className="recommendation-tab"
            id={`goal-tab-${id}`}
            ref={(button) => { buttons.current[index] = button; }}
            type="button"
            role="tab"
            aria-selected={index === active}
            aria-controls={`goal-panel-${id}`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            onKeyDown={(event) => handleKey(event, index)}
          >
            <span className="recommendation-tab-number" aria-hidden>{String(index + 1).padStart(2, "0")}</span>
            <span>{title}</span>
            <ArrowDownRight size={18} aria-hidden />
          </button>
        ))}
      </div>
      {tabs.map(({ id, panel }, index) => (
        <div
          className="recommendation-panel"
          key={id}
          id={`goal-panel-${id}`}
          role="tabpanel"
          aria-labelledby={`goal-tab-${id}`}
          hidden={index !== active}
          tabIndex={0}
        >
          {panel}
        </div>
      ))}
    </div>
  </>);
}
