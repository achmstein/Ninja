import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { CookingPot, MoreHorizontal, Package, X } from 'lucide-react'
import { type CatalogItemDto } from '@ninja/api/catalog'
import { type RecipesProposal } from '@ninja/api/inventory'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@ninja/ui/dropdown-menu'
import { useContentLanguages } from '@/lib/content-languages'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { AiButton } from '@/components/ai-button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/empty-state'
import { NinjaMark } from '@/components/ninja-mark'
import { assistErrorMessage } from '@/features/assistant/assist/errors'
import { useAiAvailable } from '@/features/assistant/assist/use-ai-available'
import { stockItemsQueryOptions } from '@/features/inventory/queries'
import { isUnitRecipe } from '@/features/inventory/stock-rules'
import { useInventoryActions } from '@/features/inventory/use-inventory-actions'
import { proposeRecipesMutation } from '../api/mutations'
import { getRecipeCostsQueryKey, getRecipesOptions, getRecipesQueryKey, getStockItemsQueryKey } from '../api/queries'
import { menuOptionsOf } from '../menu-options'
import { toMenuItemToTrack } from '../track-items'
import { RecipeBriefSheet } from './recipe-brief-sheet'
import { DeductionPreview, type StockInfo } from './recipe-editor'
import { RecipeReviewSheet } from './recipe-review-sheet'
import { RecipeSummary } from './recipe-summary'
import { CostAndMargin, RecipeEditorForm } from './stock-rule-section-parts'

type StockRuleSectionProps = {
  item: CatalogItemDto
}

/**
 * What one sale of this item takes out of stock. Three states: not
 * tracked; sold as a unit (a stock item of its own, one per sale); or a
 * recipe of slots — the coffee, the sugar, the cup — each with a default
 * and what the customer's choices make of it. Shown
 * as rows, edited in place, with a preview that picks options the way the
 * cashier does and shows what would be deducted, and the cost of a sale
 * against the price.
 */
export function StockRuleSection({ item }: StockRuleSectionProps) {
  const t = useT()
  const localized = useLocalized()
  const catalogItemId = toNumber(item.id)
  const { trackByUnit, removeRecipe, isPending } = useInventoryActions()
  const [editing, setEditing] = useState(false)
  const [stopOpen, setStopOpen] = useState(false)

  const recipes = useQuery(getRecipesOptions())
  const stockItems = useQuery(stockItemsQueryOptions())
  const recipe = recipes.data?.find((r) => toNumber(r.catalogItemId) === catalogItemId)
  const menu = useMemo(() => menuOptionsOf(item, localized), [item, localized])
  const stock = useMemo(
    () =>
      new Map<string, StockInfo>(
        (stockItems.data ?? []).map((i) => [String(i.id), { label: localized(i.name), unit: i.unit ?? '' }])
      ),
    [stockItems.data, localized]
  )

  const queryClient = useQueryClient()

  // "Propose": the assistant fills the whole recipe for this one item; the
  // review sheet (the same one "Track items" uses) shows it before anything is saved
  const assistAvailable = useAiAvailable()
  const propose = useMutation(proposeRecipesMutation())
  const languages = useContentLanguages()
  const [proposal, setProposal] = useState<RecipesProposal | null>(null)
  // The owner says what the recipe is first (or leaves it to the assistant's guess)
  const [briefOpen, setBriefOpen] = useState(false)
  const askAssistant = async (brief: string) => {
    try {
      setProposal(
        await propose.mutateAsync({
          body: { items: [toMenuItemToTrack(item, brief)], languages },
        })
      )
      setBriefOpen(false)
    } catch (error) {
      toast.error(assistErrorMessage(error))
    }
  }
  const closeProposal = () => {
    setProposal(null)
    queryClient.invalidateQueries({ queryKey: getRecipesQueryKey() })
    queryClient.invalidateQueries({ queryKey: getRecipeCostsQueryKey() })
    queryClient.invalidateQueries({ queryKey: getStockItemsQueryKey() })
  }
  const proposeButton = assistAvailable && (
    <AiButton pending={propose.isPending} onClick={() => setBriefOpen(true)}>
      {t('proposeRecipe')}
    </AiButton>
  )
  const briefSheet = (
    <RecipeBriefSheet
      open={briefOpen}
      onOpenChange={setBriefOpen}
      itemName={localized(item.name)}
      pending={propose.isPending}
      onPropose={(brief) => void askAssistant(brief)}
    />
  )
  const reviewSheet = proposal && (
    <RecipeReviewSheet
      proposals={[proposal]}
      items={[item]}
      shelf={stockItems.data ?? []}
      onOpenChange={(open) => !open && closeProposal()}
      onBack={() => setProposal(null)}
    />
  )

  // One base line of exactly one piece is the unit shortcut's shape
  const unitLine = recipe && isUnitRecipe(recipe) ? recipe.lines[0] : null

  if (recipes.isLoading || stockItems.isLoading) {
    return <Skeleton className='h-9 w-64' />
  }

  const stop = async () => {
    try {
      await removeRecipe(catalogItemId)
      setStopOpen(false)
      setEditing(false)
    } catch {
      // toasted by useInventoryActions
    }
  }

  if (editing) {
    return (
      <RecipeEditorForm
        catalogItemId={catalogItemId}
        menu={menu}
        recipe={unitLine ? undefined : recipe}
        stockItems={stockItems.data ?? []}
        onDone={() => setEditing(false)}
      />
    )
  }

  if (!recipe) {
    return (
      <>
        <EmptyState
          compact
          className='border border-dashed'
          icon={Package}
          title={t('notTrackedHint')}
          description={t('notTrackedDescription')}
          action={
            <div className='flex flex-wrap justify-center gap-2'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                disabled={isPending}
                onClick={() =>
                  trackByUnit(catalogItemId, {
                    en: item.name?.en ?? null,
                    ar: item.name?.ar ?? null,
                  }).catch(() => {
                    // toasted by useInventoryActions
                  })
                }
              >
                {isPending ? <Spinner /> : <Package />}
                {t('sellAsUnit')}
              </Button>
              <Button type='button' size='sm' onClick={() => setEditing(true)}>
                <CookingPot />
                {t('usesIngredients')}
              </Button>
              {proposeButton}
            </div>
          }
        />
        {briefSheet}
        {reviewSheet}
      </>
    )
  }

  return (
    <div className='flex flex-col gap-4'>
      {/* The actions lead: a recipe can run long, and the button that edits
          it must not sit past the end of it */}
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h3 className='flex items-center gap-2 text-sm font-medium'>
          {unitLine ? (
            <>
              <Package className='text-muted-foreground h-4 w-4' />
              {t('soldAsUnit')}{' '}
              <Link
                to='/inventory'
                search={{ item: toNumber(unitLine.stockItemId) }}
                className='underline-offset-4 hover:underline'
              >
                {localized(unitLine.name)}
              </Link>
            </>
          ) : (
            <>
              <CookingPot className='text-muted-foreground h-4 w-4' />
              {t('usesIngredients')}
            </>
          )}
        </h3>
        <div className='flex items-center gap-2'>
          <Button type='button' size='sm' onClick={() => setEditing(true)}>
            <CookingPot />
            {unitLine ? t('usesIngredientsInstead') : t('editRecipe')}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type='button' variant='ghost' size='icon' className='size-9' aria-label={t('moreActions')}>
                <MoreHorizontal className='h-4 w-4' />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
              <DropdownMenuGroup>
                {assistAvailable && (
                  <DropdownMenuItem disabled={propose.isPending} onSelect={() => setBriefOpen(true)}>
                    <NinjaMark />
                    {t('proposeRecipe')}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem variant='destructive' onSelect={() => setStopOpen(true)}>
                  <X />
                  {t('stopTracking')}
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {!unitLine && (
        <>
          <RecipeSummary recipe={recipe} menu={menu} stock={stock} />
          <DeductionPreview lines={recipe.lines} menu={menu} stock={stock} />
        </>
      )}
      <CostAndMargin item={item} />
      {briefSheet}
      {reviewSheet}

      <ConfirmDialog
        open={stopOpen}
        onOpenChange={setStopOpen}
        destructive
        title={t('stopTrackingQuestion')}
        desc={t('stopTrackingDescription')}
        confirmText={t('stopTracking')}
        isLoading={isPending}
        handleConfirm={stop}
      />
    </div>
  )
}
