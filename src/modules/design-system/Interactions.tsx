import { useState } from 'react'
import { ArrowUpRight, Copy, Ellipsis, PanelRight, Trash2 } from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/shared/ui/accordion'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger,
} from '@/shared/ui/alert-dialog'
import { Button, IconButton } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { EmptyState, ErrorState, LoadingState } from '@/shared/ui/feedback'
import { Section, SectionHeading } from '@/shared/ui/layout'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetTitle, SheetTrigger } from '@/shared/ui/sheet'
import { Skeleton } from '@/shared/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { toast } from '@/shared/ui/toast'

export function InteractionsDemo() {
  return (
    <Section id="interacoes" aria-labelledby="interacoes-titulo">
      <SectionHeading id="interacoes-titulo" title="Interações" description="Diálogos, menus e painéis com navegação por teclado." />
      <Card>
        <CardHeader><CardTitle>Sobreposições</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Dialog>
            <DialogTrigger asChild><Button variant="outline">Abrir diálogo</Button></DialogTrigger>
            <DialogContent>
              <DialogTitle>Prévia do serviço</DialogTitle>
              <DialogDescription>Confira o conteúdo antes de concluir a edição de exemplo.</DialogDescription>
              <p className="mt-5 rounded-control bg-background p-4 text-body-sm">Revisão de pontos de iluminação e interruptores.</p>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
                <DialogClose asChild><Button onClick={() => toast.success('Prévia conferida')}>Concluir</Button></DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <AlertDialog>
            <AlertDialogTrigger asChild><Button variant="destructive"><Trash2 aria-hidden="true" /> Descartar rascunho</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogTitle>Descartar este rascunho?</AlertDialogTitle>
              <AlertDialogDescription>Esta ação simula o descarte de um rascunho. As alterações de exemplo serão perdidas.</AlertDialogDescription>
              <AlertDialogFooter>
                <AlertDialogCancel>Manter rascunho</AlertDialogCancel>
                <AlertDialogAction onClick={() => toast.success('Descarte simulado')}>Descartar</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Sheet>
            <SheetTrigger asChild><Button variant="outline"><PanelRight aria-hidden="true" /> Abrir painel lateral</Button></SheetTrigger>
            <SheetContent>
              <SheetTitle>Detalhes do exemplo</SheetTitle>
              <SheetDescription>Painel auxiliar para consultar informações sem sair da página.</SheetDescription>
              <dl className="mt-6 grid gap-3 rounded-control bg-background p-4 text-body-sm">
                <div><dt className="font-semibold">Categoria</dt><dd>Iluminação</dd></div>
                <div><dt className="font-semibold">Visibilidade</dt><dd>Rascunho</dd></div>
              </dl>
              <SheetFooter><SheetClose asChild><Button>Entendi</Button></SheetClose></SheetFooter>
            </SheetContent>
          </Sheet>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><IconButton label="Mais opções" variant="outline"><Ellipsis aria-hidden="true" /></IconButton></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => toast('Prévia selecionada')}><ArrowUpRight aria-hidden="true" /> Visualizar</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => toast('Duplicação simulada')}><Copy aria-hidden="true" /> Duplicar</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled><Trash2 aria-hidden="true" /> Arquivar</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardContent>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Abas</CardTitle></CardHeader>
          <CardContent>
            <Tabs defaultValue="publico">
              <TabsList aria-label="Área do projeto">
                <TabsTrigger value="publico">Site público</TabsTrigger>
                <TabsTrigger value="painel">Painel</TabsTrigger>
              </TabsList>
              <TabsContent value="publico" className="text-body-sm text-muted-foreground">Componentes voltados aos visitantes da JDF.</TabsContent>
              <TabsContent value="painel" className="text-body-sm text-muted-foreground">Componentes para fluxos internos da equipe.</TabsContent>
            </Tabs>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Seções expansíveis</CardTitle></CardHeader>
          <CardContent>
            <Accordion type="single" collapsible>
              <AccordionItem value="acao">
                <AccordionTrigger>Quando usar um diálogo?</AccordionTrigger>
                <AccordionContent>Use para revisar um conteúdo ou confirmar uma ação que exige atenção.</AccordionContent>
              </AccordionItem>
              <AccordionItem value="erro">
                <AccordionTrigger>Onde mostrar um erro?</AccordionTrigger>
                <AccordionContent>Associe um erro de preenchimento ao campo. Use um estado de erro quando a seção inteira falhar.</AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>
      </div>
    </Section>
  )
}

export function FeedbackDemo() {
  const [recovered, setRecovered] = useState(false)

  return (
    <Section id="feedback" aria-labelledby="feedback-titulo">
      <SectionHeading id="feedback-titulo" title="Feedback" description="Estados de conteúdo e notificações para informar o que está acontecendo." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <EmptyState title="Nenhum material cadastrado" description="Os itens adicionados aparecerão aqui." />
        {recovered ? (
          <EmptyState title="Consulta concluída" description="A recuperação foi simulada." action={<Button variant="outline" onClick={() => setRecovered(false)}>Simular erro</Button>} />
        ) : (
          <ErrorState title="Falha ao carregar a lista" description="Tente consultar os materiais novamente." action={<Button variant="outline" onClick={() => setRecovered(true)}>Tentar novamente</Button>} />
        )}
        <LoadingState title="Carregando materiais" description="A lista aparece após a consulta." />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Skeleton</CardTitle></CardHeader>
          <CardContent className="grid gap-3" role="group" aria-busy="true" aria-label="Prévia da estrutura em carregamento">
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="grid flex-1 gap-2">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
            <Skeleton className="h-10" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Notificações</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => toast.success('Alterações salvas')}>Sucesso</Button>
            <Button variant="outline" onClick={() => toast.warning('Revisão pendente')}>Atenção</Button>
            <Button variant="outline" onClick={() => toast.error('Falha ao salvar', { description: 'Confira os dados e tente novamente.' })}>Erro</Button>
          </CardContent>
        </Card>
      </div>
    </Section>
  )
}
