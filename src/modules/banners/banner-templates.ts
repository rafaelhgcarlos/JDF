import { bannerContent } from './banner-model'
import type { BannerContent, BannerFields } from './banner-model'

export type BannerTemplate = {
  id: 'institutional' | 'promotion' | 'services' | 'products' | 'custom'
  label: string
  description: string
  content: BannerContent
}

export function bannerTemplates(catalogEnabled: boolean): BannerTemplate[] {
  const productDestination = catalogEnabled ? '/produtos' : '/contato'
  const productButton = catalogEnabled ? 'Ver produtos' : 'Fale conosco'
  return [
    {
      id: 'institutional', label: 'Institucional', description: 'Marca e apresentação',
      content: bannerContent({
        title: 'Crescendo junto com você!', subtitle: 'Materiais e serviços elétricos.',
        buttonLabel: 'Conheça a JDF', destination: '/sobre', alignment: 'left', background: 'institutional', overlay: 65,
      }),
    },
    {
      id: 'promotion', label: 'Promoção', description: 'Campanhas e destaques',
      content: bannerContent({
        title: 'Confira nossos destaques', subtitle: 'Consulte os detalhes e a disponibilidade.',
        buttonLabel: productButton, destination: productDestination, alignment: 'center', background: 'promotion', overlay: 55,
      }),
    },
    {
      id: 'services', label: 'Serviços', description: 'Apresentação de serviços',
      content: bannerContent({
        title: 'Serviços para seus projetos', subtitle: 'Conheça os serviços da JDF.',
        buttonLabel: 'Ver serviços', destination: '/servicos', alignment: 'left', background: 'services', overlay: 75,
      }),
    },
    {
      id: 'products', label: 'Produtos', description: 'Materiais e categorias',
      content: bannerContent({
        title: 'Materiais para seus projetos', subtitle: 'Encontre o que precisa para a próxima etapa.',
        buttonLabel: productButton, destination: productDestination, alignment: 'right', background: 'products', overlay: 65,
      }),
    },
    {
      id: 'custom', label: 'Personalizado', description: 'Comece com uma tela em branco',
      content: bannerContent(),
    },
  ]
}

export function applyBannerTemplate(fields: BannerFields, template: BannerTemplate): BannerFields {
  return { ...fields, ...template.content, image: fields.image }
}
