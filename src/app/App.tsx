import { MemoryRouter } from 'react-router'
import { Button } from '@/shared/components/Button'
import { LinkButton } from '@/shared/components/LinkButton'

export function App() {
  return (
    <MemoryRouter>
      <main className="space-y-4 p-6">
        <h1>COW MODE</h1>
        <h2>ボタンの確認</h2>
        <div className="flex flex-wrap gap-4">
          <Button>primary</Button>
          <Button variant="secondary">secondary</Button>
          <Button disabled>disabled</Button>
          <Button variant="secondary" disabled>
            disabled
          </Button>
          <LinkButton to="/shop">LinkButton</LinkButton>
          <LinkButton to="/shop" variant="secondary">
            LinkButton
          </LinkButton>
        </div>
        <p className="bg-surface rounded-card p-4">surface の上の文字</p>
      </main>
    </MemoryRouter>
  )
}
