import Markdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'

// Match the formatting offered by the service editor, using semantic, read-only HTML.
export function PublicServiceDescription({ value }: { value: string }) {
  return <div className="service-prose">
    <Markdown remarkPlugins={[remarkBreaks]} skipHtml unwrapDisallowed
      allowedElements={['p', 'h1', 'h2', 'h3', 'h4', 'strong', 'em', 'ul', 'ol', 'li', 'br']}
      components={{
        h1: ({ children }) => <h3>{children}</h3>,
        h2: ({ children }) => <h3>{children}</h3>,
        h3: ({ children }) => <h4>{children}</h4>,
        h4: ({ children }) => <h5>{children}</h5>,
      }}>{value}</Markdown>
  </div>
}
