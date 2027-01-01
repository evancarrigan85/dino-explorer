/** how one speaks of one of them: the first word of its name, unless its band says what to say (engine/troupe.ts, `called`) */
export const calledOf = (b: { name: string; called?: string }) => b.called ?? b.name.split(' ')[0];
