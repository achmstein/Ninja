import { createFileRoute } from '@tanstack/react-router'
import { useMenuData } from '@/features/menu/components/data/use-menu'
import { MenuScreen } from '@/features/menu/components/menu-screen'

export const Route = createFileRoute('/')({
  component: MenuPage,
})

function MenuPage() {
  return <MenuScreen menu={useMenuData()} />
}
