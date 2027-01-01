import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { EXERCISES as EX_EN } from '../data/exercises';
import { GROUPS as GR_EN } from '../data/groups';
import { MUSCLES as MU_EN } from '../data/muscles';
import { PROGRAM as PR_EN, RULES as RU_EN } from '../data/program';
import { PRINCIPLES as PRI_EN } from '../data/science';
import type { Exercise, Group, GroupId, Muscle, MuscleId } from '../data/types';
import type { ProgramDay } from '../data/program';
import type { Principle } from '../data/science';
import { CS_GROUPS, CS_PRINCIPLES, CS_PROGRAM, CS_RULES } from './cs-content';
import { CS_EXERCISES } from './cs-exercises';
import { CS_MUSCLES } from './cs-muscles';
import { UI_CS, UI_EN, type UIKey } from './ui';

export type Lang = 'en' | 'cs';

export interface Content {
  lang: Lang;
  MUSCLES: Muscle[];
  MUSCLE_BY_ID: Record<MuscleId, Muscle>;
  GROUPS: Group[];
  GROUP_BY_ID: Record<GroupId, Group>;
  EXERCISES: Exercise[];
  EXERCISE_BY_ID: Record<string, Exercise>;
  PROGRAM: ProgramDay[];
  RULES: { title: string; text: string }[];
  PRINCIPLES: Principle[];
}

const index = <T extends { id: string }>(list: T[]) => Object.fromEntries(list.map((x) => [x.id, x]));

function build(lang: Lang): Content {
  const cs = lang === 'cs';
  const MUSCLES = cs ? MU_EN.map((m) => ({ ...m, sub: undefined, fact: undefined, ...CS_MUSCLES[m.id] })) : MU_EN;
  const GROUPS = cs ? GR_EN.map((g) => ({ ...g, ...CS_GROUPS[g.id] })) : GR_EN;
  const EXERCISES = cs
    ? EX_EN.map((e) => {
        const t = CS_EXERCISES[e.id as keyof typeof CS_EXERCISES];
        return { ...e, ...t, rest: t.rest ?? e.rest.replace(/(\d)\.(\d)/g, '$1,$2') };
      })
    : EX_EN;
  const PROGRAM = cs ? PR_EN.map((d) => ({ ...d, ...CS_PROGRAM[d.id] })) : PR_EN;
  const RULES = cs ? CS_RULES : RU_EN;
  const PRINCIPLES = cs ? PRI_EN.map((p) => ({ ...p, ...CS_PRINCIPLES[p.id] })) : PRI_EN;
  return {
    lang,
    MUSCLES,
    MUSCLE_BY_ID: index(MUSCLES) as Record<MuscleId, Muscle>,
    GROUPS,
    GROUP_BY_ID: index(GROUPS) as Record<GroupId, Group>,
    EXERCISES,
    EXERCISE_BY_ID: index(EXERCISES),
    PROGRAM,
    RULES,
    PRINCIPLES,
  };
}

const CONTENT: Record<Lang, Content> = { en: build('en'), cs: build('cs') };
const STRINGS: Record<Lang, Record<UIKey, string>> = { en: UI_EN, cs: UI_CS };

const KEY = 'ma-jazyk';
const initial = (): Lang => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'cs' || saved === 'en') return saved;
  } catch {}
  return /^(cs|sk)\b/i.test(navigator.language) ? 'cs' : 'en';
};

const Ctx = createContext<{ lang: Lang; toggle: () => void }>({ lang: 'en', toggle: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initial);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const toggle = useCallback(() => {
    const next = lang === 'en' ? 'cs' : 'en';
    setLang(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {}
  }, [lang]);
  const value = useMemo(() => ({ lang, toggle }), [lang, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

export const useContent = (): Content => CONTENT[useContext(Ctx).lang];

export type T = (key: UIKey, vars?: Record<string, string | number>) => string;

export function useT(): T {
  const { lang } = useContext(Ctx);
  return useCallback<T>(
    (key, vars) => {
      let s = STRINGS[lang][key];
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
      return s;
    },
    [lang],
  );
}
