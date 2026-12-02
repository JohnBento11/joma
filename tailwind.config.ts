import type {Config} from 'tailwindcss'
export default {content:['./app/**/*.tsx','./components/**/*.tsx'],theme:{extend:{colors:{bg:'var(--bg)',surface:'var(--surface)',surface2:'var(--surface2)',line:'var(--line)',text:'var(--text)',muted:'var(--muted)',accent:'var(--accent)'},fontFamily:{sans:['var(--font)','system-ui','sans-serif']}}},plugins:[]} satisfies Config
