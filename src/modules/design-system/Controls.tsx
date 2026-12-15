import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, Bell, Check, CircleAlert, Info, Package, Wrench } from 'lucide-react'
import { Avatar } from '@/shared/ui/avatar'
import { Badge } from '@/shared/ui/badge'
import { Button, IconButton } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/shared/ui/card'
import { Checkbox } from '@/shared/ui/checkbox'
import { Label } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Section, SectionHeading } from '@/shared/ui/layout'
import { Select } from '@/shared/ui/select'
import { Separator } from '@/shared/ui/separator'
import { Switch } from '@/shared/ui/switch'
import { Textarea } from '@/shared/ui/textarea'
import { toast } from '@/shared/ui/toast'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

const variants = [
  ['primary', 'Principal'], ['secondary', 'Secundário'], ['outline', 'Contorno'],
  ['ghost', 'Discreto'], ['destructive', 'Destrutivo'], ['link', 'Link'],
] as const

export function ButtonsDemo() {
  return (
    <Section id="botoes" aria-labelledby="botoes-titulo">
      <SectionHeading id="botoes-titulo" title="Botões" description="Variantes, tamanhos e estados de ação." />
      <Card>
        <CardHeader><CardTitle>Variantes</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {variants.map(([variant, label]) => (
            <Button key={variant} variant={variant} onClick={() => toast.info('Botão acionado', { description: label })}>
              {label}{variant === 'primary' && <ArrowRight aria-hidden="true" />}
            </Button>
          ))}
        </CardContent>
        <Separator />
        <CardHeader><CardTitle>Tamanhos e estados</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button size="sm" variant="outline" onClick={() => toast('Tamanho pequeno')}>Pequeno</Button>
          <Button size="md" variant="outline" onClick={() => toast('Tamanho médio')}>Médio</Button>
          <Button size="lg" variant="outline" onClick={() => toast('Tamanho grande')}>Grande</Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <IconButton label="Testar notificação" variant="outline" onClick={() => toast('Notificação de exemplo')}>
                <Bell aria-hidden="true" />
              </IconButton>
            </TooltipTrigger>
            <TooltipContent>Mostra uma notificação de exemplo.</TooltipContent>
          </Tooltip>
          <Button loading>Salvando</Button>
          <Button variant="secondary" disabled>Desabilitado</Button>
        </CardContent>
      </Card>
    </Section>
  )
}

export function FormsDemo() {
  const email = useRef<HTMLInputElement>(null)
  const [result, setResult] = useState<'idle' | 'error' | 'success'>('idle')

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = email.current
    if (!input) return

    if (!input.validity.valid) {
      setResult('error')
      input.focus()
      return
    }

    setResult('success')
    toast.success('Formulário validado', { description: 'A demonstração usa dados fictícios.' })
  }

  return (
    <Section id="formularios" aria-labelledby="formularios-titulo">
      <SectionHeading id="formularios-titulo" title="Formulários" description="Experimente enviar com um e-mail inválido e depois corrija o valor." />
      <Card>
        <CardContent>
          <form className="grid gap-5" noValidate onSubmit={validate}>
            <div className="grid gap-5 md:grid-cols-2">
              <Input label="Nome" name="nome" defaultValue="Marina Costa" autoComplete="off" />
              <Input
                ref={email}
                label="E-mail (obrigatório)"
                name="email"
                type="email"
                autoComplete="off"
                required
                defaultValue="marina@"
                hint="Use o formato nome@exemplo.com."
                error={result === 'error' ? 'Informe um e-mail válido.' : undefined}
                success={result === 'success' ? 'Formato de e-mail válido.' : undefined}
                onChange={() => setResult('idle')}
              />
              <Select label="Categoria" name="categoria" defaultValue="eletrica">
                <option value="eletrica">Elétrica</option>
                <option value="hidraulica">Hidráulica</option>
                <option value="ferragens">Ferragens</option>
              </Select>
              <Input label="Referência" value="Gerada no cadastro" disabled />
            </div>
            <Textarea label="Observações" name="observacoes" placeholder="Descreva o exemplo" />
            <fieldset className="grid min-w-0 gap-1">
              <legend className="text-label font-semibold">Preferências de demonstração</legend>
              <div className="flex items-center gap-1">
                <Checkbox id="demo-revisao" name="revisao" defaultChecked />
                <Label className="cursor-pointer" htmlFor="demo-revisao">Marcar para revisão</Label>
              </div>
              <div className="flex items-center gap-1">
                <Switch id="demo-pre-visualizacao" name="preview" />
                <Label className="cursor-pointer" htmlFor="demo-pre-visualizacao">Ativar prévia</Label>
              </div>
            </fieldset>
            <div><Button type="submit">Validar formulário</Button></div>
          </form>
        </CardContent>
      </Card>
    </Section>
  )
}

export function CardsDemo() {
  return (
    <Section id="cartoes" aria-labelledby="cartoes-titulo">
      <SectionHeading id="cartoes-titulo" title="Cartões e status" description="Exemplos de composição com conteúdo fictício." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <span className="grid size-11 place-items-center rounded-control bg-muted text-secondary-hover"><Wrench aria-hidden="true" className="size-5" /></span>
            <CardTitle>Revisão de instalação</CardTitle>
            <CardDescription>Exemplo de cartão que apresenta um serviço.</CardDescription>
          </CardHeader>
          <CardContent><Badge variant="success"><Check aria-hidden="true" /> Disponível</Badge></CardContent>
          <CardFooter>
            <Button variant="outline" onClick={() => toast.info('Revisão de instalação', { description: 'Exemplo de ação em um cartão.' })}>Ver detalhes <ArrowRight aria-hidden="true" /></Button>
          </CardFooter>
        </Card>
        <Card>
          <CardHeader>
            <span className="grid size-11 place-items-center rounded-control bg-muted text-secondary-hover"><Package aria-hidden="true" className="size-5" /></span>
            <CardTitle>Cadastro de material</CardTitle>
            <CardDescription>Exemplo de cartão para revisão interna.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Badge variant="warning"><Info aria-hidden="true" /> Em revisão</Badge>
            <Badge variant="destructive"><CircleAlert aria-hidden="true" /> Ação necessária</Badge>
          </CardContent>
          <CardFooter>
            <Avatar initials="MC" />
            <div><p className="text-label font-semibold">Marina Costa</p><p className="text-caption text-muted-foreground">Responsável</p></div>
          </CardFooter>
        </Card>
      </div>
    </Section>
  )
}
