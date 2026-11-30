import { createFileRoute } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { useItemPage } from '@/features/menu/screens'

export const Route = createFileRoute('/item/$itemId')({
  component: ItemPage,
})

/** An item by its link, drawn by the business's theme */
function ItemPage() {
  const { itemId } = Route.useParams()
  return useThemedScreen('item', useItemPage(Number(itemId)))
}
