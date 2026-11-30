import { createFileRoute } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { useMenuData } from '@/features/menu/public'

export const Route = createFileRoute('/')({
  component: MenuPage,
})

function MenuPage() {
  return useThemedScreen('menu', { menu: useMenuData() })
}
