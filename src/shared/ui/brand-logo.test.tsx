import { cleanup, render, screen } from '@testing-library/react'
import { run } from 'axe-core'
import { afterEach, describe, expect, it } from 'vitest'
import { ThemeContext } from '@/shared/theme/theme-context'
import { BrandLogo } from './brand-logo'

describe('BrandLogo com superfÃ­cie ligada ao tema', () => {
  it('seleciona uma arte legÃ­vel para o tema efetivo', () => {
    const theme = { preference: 'dark' as const, resolvedTheme: 'dark' as const, setPreference: () => undefined }
    const { rerender } = render(<ThemeContext.Provider value={theme}><BrandLogo variant="auto" surface="theme" /></ThemeContext.Provider>)
    expect(screen.getByRole('img').getAttribute('src')).toContain('logo-jdf-orange.webp')

    rerender(<ThemeContext.Provider value={{ ...theme, preference: 'light', resolvedTheme: 'light' }}><BrandLogo variant="auto" surface="theme" /></ThemeContext.Provider>)
    expect(screen.getByRole('img').getAttribute('src')).toContain('logo-jdf-black.webp')
  })
})

afterEach(cleanup)

describe('BrandLogo', () => {
  it.each([
    ['orange', 'logo-jdf-orange.webp'],
    ['blue', 'logo-jdf-blue.webp'],
    ['white', 'logo-jdf-white.webp'],
    ['black', 'logo-jdf-black.webp'],
    ['lightning', 'jdf-lightning.webp'],
  ] as const)('usa o arquivo oficial da variante %s sem alterar a proporção', (variant, filename) => {
    render(<BrandLogo variant={variant} />)
    const image = screen.getByRole('img')
    expect(image.getAttribute('src')).toContain(filename)
    expect(image.getAttribute('width')).toBe(variant === 'lightning' ? '1080' : '1920')
    expect(image.getAttribute('height')).toBe(variant === 'lightning' ? '1080' : '772')
  })

  it.each([
    ['light', 'logo-jdf-black.webp'],
    ['dark', 'logo-jdf-orange.webp'],
    ['institutional', 'logo-jdf-orange.webp'],
    ['compact', 'jdf-lightning.webp'],
  ] as const)('seleciona a versão apropriada para superfície %s', (surface, filename) => {
    render(<BrandLogo variant="auto" surface={surface} />)
    expect(screen.getByRole('img').getAttribute('src')).toContain(filename)
  })

  it('mantém nome acessível para o símbolo em uso compacto e permite decoração', () => {
    const { rerender } = render(<BrandLogo variant="lightning" />)
    expect(screen.getByRole('img', { name: 'Símbolo da JDF' })).toBeTruthy()

    rerender(<BrandLogo variant="lightning" decorative />)
    expect(screen.queryByRole('img')).toBeNull()
    expect(document.querySelector('img')?.getAttribute('alt')).toBe('')
  })

  it('oferece tamanhos responsivos sem exceder o contêiner e passa na regra de texto alternativo', async () => {
    const { container } = render(<BrandLogo variant="auto" surface="institutional" size="responsive" />)
    const image = screen.getByRole('img')
    expect(image.className).toContain('w-32')
    expect(image.className).toContain('sm:w-40')
    expect(image.className).toContain('lg:w-48')
    expect(image.className).toContain('max-w-full')
    const { violations } = await run(container, { runOnly: ['image-alt'] })
    expect(violations).toEqual([])
  })
})
