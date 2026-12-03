export const KINDS:Record<string,string>={curso:'Curso',materia:'Matéria',disciplina:'Disciplina',projeto:'Projeto acadêmico',trilha:'Trilha de aprendizagem'}
export const COLORS:Record<string,string>={stone:'#171c24',amber:'#26262a',sage:'#18262a',slate:'#192431',rose:'#25222b'}
export type Subject={id:string;name:string;kind:string;description:string|null;parent_id:string|null}
export type Note={id:string;body:string;color:string;pinned:boolean;tags:string[];subject_id:string|null;x:number;y:number;w:number;h:number}
export type Edit=Partial<Pick<Note,'body'|'color'|'pinned'|'tags'|'subject_id'>>
