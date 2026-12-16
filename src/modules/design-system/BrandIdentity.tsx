import { Card, CardContent } from '@/shared/ui/card'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { Section, SectionHeading } from '@/shared/ui/layout'
import profileImage from '@/assets/brand/jdf-profile.webp'

const colorways = [
  { name: 'Azul institucional', start: '#436D90', end: '#263063', token: '--brand-gradient-blue' },
  { name: 'Laranja institucional', start: '#F1911F', end: '#E85D3A', token: '--brand-gradient-orange' },
  { name: 'Amarelo institucional', start: '#F9C914', end: '#F1911F', token: '--brand-gradient-yellow' },
  { name: 'Branco institucional', start: '#FFFFFF', end: '#DADADA', token: '--brand-gradient-white' },
]

const officialVersions = [
  { variant: 'orange', title: 'Laranja', surface: 'dark', className: 'bg-[#111C2E]' },
  { variant: 'blue', title: 'Azul · subtítulo branco', surface: 'dark', className: 'bg-[#263063]' },
  { variant: 'white', title: 'Branca', surface: 'dark', className: 'bg-[#263063]' },
  { variant: 'black', title: 'Preta · aplicação positiva', surface: 'light', className: 'bg-white' },
] as const

export function BrandIdentity() {
  return (
    <Section id="identidade-da-marca" aria-labelledby="identidade-da-marca-titulo">
      <SectionHeading
        id="identidade-da-marca-titulo"
        title="Identidade da marca"
        description="Arquivos oficiais e aplicações conforme as superfícies previstas no manual da JDF."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {officialVersions.map(({ variant, title, surface, className }) => (
          <Card key={variant} className="overflow-hidden shadow-none">
            <div className={'grid min-h-36 place-items-center px-6 py-7 sm:min-h-44 ' + className}>
              <BrandLogo variant={variant} surface={surface} size="responsive" decorative />
            </div>
            <CardContent className="py-3"><h3 className="text-label font-semibold">Logo {title}</h3></CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(16rem,0.7fr)]">
        <Card>
          <CardContent className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <h3 className="text-h4 font-semibold">Símbolo e usos compactos</h3>
              <p className="mt-1 max-w-prose text-body-sm text-muted-foreground">Use o raio oficial quando a assinatura completa não couber. O nome acessível continua presente no controle que contém o símbolo.</p>
            </div>
            <div className="flex items-center gap-5">
              <div className="grid size-16 place-items-center bg-[#263063]"><BrandLogo variant="lightning" size="xs" decorative /></div>
              <div className="grid gap-2">
                <BrandLogo variant="auto" surface="light" size="sm" decorative />
                <BrandLogo variant="auto" surface="institutional" size="sm" decorative />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="overflow-hidden">
          <CardContent className="grid gap-3">
            <h3 className="text-h4 font-semibold">Imagem de perfil</h3>
            <p className="text-body-sm text-muted-foreground">O arquivo quadrado é reservado para avatar e compartilhamento futuro (US-020). Não use como logotipo horizontal.</p>
            <div className="grid size-24 place-items-center border border-border bg-[#263063]">
              <img src={profileImage} width={1080} height={1080} alt="" aria-hidden="true" className="size-full object-contain" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {colorways.map(({ name, start, end, token }) => (
          <Card key={token} className="overflow-hidden shadow-none">
            <div aria-hidden="true" className="h-20" style={{ background: `var(${token})` }} />
            <CardContent className="grid gap-1 py-3">
              <h3 className="text-label font-semibold">{name}</h3>
              <p className="text-caption text-muted-foreground"><code>{start}</code> → <code>{end}</code></p>
              <code className="text-caption text-muted-foreground">{token}</code>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="grid gap-5">
          <div>
            <h3 className="text-h4 font-semibold">Tamanhos responsivos</h3>
            <p className="mt-1 text-body-sm text-muted-foreground">A imagem mantém a proporção original de 1920 × 772; a versão do raio mantém 1080 × 1080.</p>
          </div>
          <div className="flex min-h-24 flex-wrap items-center gap-x-8 gap-y-5">
            {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((size) => (
              <div key={size} className="grid min-w-10 justify-items-center gap-2">
                <BrandLogo variant="black" size={size} decorative />
                <code className="text-caption text-muted-foreground">{size}</code>
              </div>
            ))}
          </div>
          <ul className="grid gap-2 border-t border-border pt-4 text-body-sm text-muted-foreground sm:grid-cols-2">
            <li>Não estique, corte, gire nem altere as cores dos arquivos oficiais.</li>
            <li>Em fundo claro, use a versão preta; a versão azul tem subtítulo branco.</li>
            <li>Sobre o painel institucional azul, use preferencialmente a versão laranja.</li>
            <li>Evite aplicar sombras, contornos, filtros ou gradientes diretamente na arte.</li>
          </ul>
        </CardContent>
      </Card>
    </Section>
  )
}
