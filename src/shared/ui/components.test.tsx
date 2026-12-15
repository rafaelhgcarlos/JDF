import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { run } from 'axe-core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from './alert-dialog'
import { Button, IconButton } from './button'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './dialog'
import { Checkbox } from './checkbox'
import { Label } from './field'
import { Input } from './input'
import { Select } from './select'
import { Switch } from './switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs'

afterEach(cleanup)

describe('Componentes da JDF', () => {
  it('bloqueia ações durante o carregamento e quando desabilitadas', async () => {
    const user = userEvent.setup()
    const select = vi.fn()
    const { rerender } = render(<Button onClick={select} loading>Salvar</Button>)
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Salvar' })

    expect(button.disabled).toBe(true)
    expect(button.getAttribute('aria-busy')).toBe('true')
    await user.click(button)
    rerender(<Button onClick={select} disabled>Salvar</Button>)
    expect(button.disabled).toBe(true)
    expect(button.hasAttribute('aria-busy')).toBe(false)
    await user.click(button)
    expect(select).not.toHaveBeenCalled()
    rerender(<Button onClick={select}>Salvar</Button>)
    await user.click(button)
    expect(select).toHaveBeenCalledOnce()
  })

  it.each([
    ['primary', 'bg-primary'], ['secondary', 'bg-secondary'], ['outline', 'border-input'],
    ['ghost', 'hover:bg-muted'], ['destructive', 'bg-destructive'], ['link', 'underline'],
  ] as const)('aplica a variante %s ao botão', (variant, token) => {
    render(<Button variant={variant} size="lg">Continuar</Button>)
    const button = screen.getByRole('button', { name: 'Continuar' })
    expect(button.classList.contains(token)).toBe(true)
    expect(button.classList.contains('min-h-12')).toBe(true)
  })

  it('associa a instrução e o erro ao campo e atualiza o estado após correção', () => {
    const { rerender } = render(<Input label="E-mail" hint="Use o e-mail comercial." error="Informe um e-mail válido." />)
    const field = screen.getByRole('textbox', {
      name: 'E-mail', description: 'Use o e-mail comercial. Informe um e-mail válido.',
    })
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByRole('alert').textContent).toBe('Informe um e-mail válido.')

    rerender(<Input label="E-mail" hint="Use o e-mail comercial." success="Formato válido." />)
    expect(field.hasAttribute('aria-invalid')).toBe(false)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('status').textContent).toBe('Formato válido.')
  })

  it('abre o diálogo com teclado, fecha com Escape e restaura o foco', async () => {
    const user = userEvent.setup()
    render(
      <Dialog>
        <DialogTrigger asChild><Button>Abrir</Button></DialogTrigger>
        <DialogContent>
          <DialogTitle>Editar exemplo</DialogTitle>
          <DialogDescription>Preencha o nome para continuar.</DialogDescription>
          <Input label="Nome" />
        </DialogContent>
      </Dialog>,
    )
    const trigger = screen.getByRole('button', { name: 'Abrir' })
    await user.tab()
    expect(document.activeElement).toBe(trigger)
    await user.keyboard('{Enter}')
    const dialog = screen.getByRole('dialog', { name: 'Editar exemplo' })
    expect(document.activeElement).toBe(within(dialog).getByRole('textbox', { name: 'Nome' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  it('foca a opção segura em uma confirmação destrutiva', async () => {
    const user = userEvent.setup()
    const discard = vi.fn()
    render(
      <AlertDialog>
        <AlertDialogTrigger asChild><Button>Revisar descarte</Button></AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle>Descartar rascunho?</AlertDialogTitle>
          <AlertDialogDescription>As alterações serão perdidas.</AlertDialogDescription>
          <AlertDialogCancel>Manter</AlertDialogCancel>
          <AlertDialogAction onClick={discard}>Descartar</AlertDialogAction>
        </AlertDialogContent>
      </AlertDialog>,
    )
    const trigger = screen.getByRole('button', { name: 'Revisar descarte' })
    await user.click(trigger)
    const dialog = screen.getByRole('alertdialog', { name: 'Descartar rascunho?' })
    expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Manter' }))
    await user.keyboard('{Escape}')
    expect(discard).not.toHaveBeenCalled()
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  it('opera abas com setas e alterna checkbox e switch com Espaço', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Tabs defaultValue="a">
          <TabsList aria-label="Visualização">
            <TabsTrigger value="a">Primeira</TabsTrigger>
            <TabsTrigger value="b">Segunda</TabsTrigger>
          </TabsList>
          <TabsContent value="a" tabIndex={-1}>Conteúdo inicial</TabsContent>
          <TabsContent value="b" tabIndex={-1}>Conteúdo seguinte</TabsContent>
        </Tabs>
        <Checkbox id="revisar" /><Label htmlFor="revisar">Revisar</Label>
        <Switch id="previa" /><Label htmlFor="previa">Mostrar prévia</Label>
      </>,
    )

    await user.tab()
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Primeira' }))
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Segunda')
    expect(screen.getByRole('tabpanel').textContent).toBe('Conteúdo seguinte')
    await user.tab()
    const checkbox = screen.getByRole('checkbox', { name: 'Revisar' })
    expect(document.activeElement).toBe(checkbox)
    await user.keyboard('[Space]')
    expect(checkbox.getAttribute('aria-checked')).toBe('true')
    await user.tab()
    const status = screen.getByRole('switch', { name: 'Mostrar prévia' })
    expect(document.activeElement).toBe(status)
    await user.keyboard('[Space]')
    expect(status.getAttribute('aria-checked')).toBe('true')
  })

  it('passa nas regras do axe sobre nomes de controles e atributos ARIA', async () => {
    const { container } = render(
      <form>
        <Input label="Nome" required error="Informe um nome." />
        <Select label="Categoria"><option>Elétrica</option></Select>
        <IconButton label="Fechar"><span aria-hidden="true">×</span></IconButton>
        <Button loading>Salvar</Button>
      </form>,
    )
    const { violations } = await run(container, {
      runOnly: { type: 'rule', values: ['label', 'select-name', 'button-name', 'aria-valid-attr-value'] },
    })
    expect(violations).toEqual([])
  })
})
