import { closestCenter, DndContext } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import {
  Coffee,
  CookingPot,
  MoreHorizontal,
  Pencil,
  Plus,
  ScanLine,
  Tag,
  ListChecks,
  Trash2,
  LayoutGrid,
  List,
  Undo2,
} from 'lucide-react'
import { type CatalogItemDto, type CatalogTypeDto } from '@ninja/api/catalog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@ninja/ui/dropdown-menu'
import { MENU_SCAN_ACCEPT } from '@/lib/image'
import { toNumber } from '@/lib/money'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { Grip, Sortable } from '@/components/sortable'
import { SearchInput } from '@/components/unit-input'
import { MenuPage } from './menu-page'
import { MenuCard, MenuRow } from './menu-rows'
import { MenuSheets } from './menu-sheets'
import { useMenuManagement } from './use-menu-management'

export type Section = {
  /** `null` for items whose category no longer exists */
  category: CatalogTypeDto | null
  items: CatalogItemDto[]
}

/**
 * The menu as customers see it: every category in display order with its
 * items under it. Categories are managed from their heading, items open
 * on click, both are reordered by dragging the grip; the only other control
 * on a row is the availability switch.
 */
export function MenuManagement() {
  const { scanInputRef, ...f } = useMenuManagement()
  return (
    <>
      <MenuPage
        actions={
          <>
            {/* A scan takes a while: it says so where it was started */}
            {f.scan.isScanning && (
              <Button variant='outline' disabled>
                <Spinner />
                {f.t('readingMenu')}
              </Button>
            )}
            <Button onClick={() => f.newItem()}>
              <Plus />
              {f.t('addItem')}
            </Button>
            {/* One button for the page; the rest is behind More */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant='outline' size='icon' className='relative size-9' aria-label={f.t('moreActions')}>
                  <MoreHorizontal className='h-4 w-4' />
                  {f.features.inventory && f.untracked.length > 0 && (
                    <span className='bg-primary absolute -end-0.5 -top-0.5 size-2 rounded-full' />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end'>
                <DropdownMenuItem onClick={() => f.setCategoryDialog({ category: null })}>
                  <Tag className='h-4 w-4' />
                  {f.t('addCategory')}
                </DropdownMenuItem>
                {f.scan.available && (
                  <DropdownMenuItem disabled={f.scan.isScanning} onClick={() => scanInputRef.current?.click()}>
                    <ScanLine className='h-4 w-4' />
                    {f.t('scanMenu')}
                  </DropdownMenuItem>
                )}
                {f.scanUndo.last && (
                  <DropdownMenuItem onClick={() => f.setUndoScanOpen(true)}>
                    <Undo2 className='h-4 w-4' />
                    {f.t('undoLastScan')}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => f.setDeleteManyOpen(true)}>
                  <ListChecks className='h-4 w-4' />
                  {f.t('deleteManyItems')}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => f.setDeletedOpen(true)}>
                  <Trash2 className='h-4 w-4' />
                  {f.t('deletedItems')}
                </DropdownMenuItem>
                {f.features.inventory && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => f.setTrackOpen(true)}>
                      <CookingPot className='h-4 w-4' />
                      {f.t('trackItems')}
                      {f.untracked.length > 0 && (
                        <Badge variant='secondary' className='ms-auto tabular-nums'>
                          {f.untracked.length}
                        </Badge>
                      )}
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      >
        {/* No `capture`: the native chooser offers the camera and the
            gallery, and a menu often arrives as a photo */}
        {f.scan.available && (
          <input
            ref={scanInputRef}
            type='file'
            accept={MENU_SCAN_ACCEPT}
            multiple
            className='hidden'
            onChange={(e) => {
              const files = [...(e.target.files ?? [])]
              e.target.value = ''
              void f.scan.scanFiles(files)
            }}
          />
        )}
        {/* Finding and viewing: the search, and list or photos beside it */}
        <div className='flex items-center gap-2'>
          <SearchInput
            className='min-w-0 flex-1 sm:w-80 sm:flex-none'
            value={f.search.q ?? ''}
            onChange={(e) =>
              f.navigate({
                search: (prev) => ({
                  ...prev,
                  q: e.target.value || undefined,
                }),
              })
            }
            placeholder={f.t('searchItemsPlaceholder')}
          />
          <ToggleGroup
            type='single'
            variant='outline'
            size='sm'
            className='ms-auto'
            value={f.photos ? 'photos' : 'list'}
            onValueChange={(value) =>
              value &&
              f.navigate({
                search: (prev) => ({
                  ...prev,
                  view: value === 'photos' ? 'photos' : undefined,
                }),
              })
            }
            aria-label={f.t('menuView')}
          >
            <ToggleGroupItem value='list' aria-label={f.t('menuViewList')}>
              <List className='size-4' />
            </ToggleGroupItem>
            <ToggleGroupItem value='photos' aria-label={f.t('menuViewPhotos')}>
              <LayoutGrid className='size-4' />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        {f.itemsQuery.isError || f.categoriesQuery.isError ? (
          <ErrorState
            error={f.itemsQuery.error ?? f.categoriesQuery.error}
            onRetry={() => {
              f.itemsQuery.refetch()
              f.categoriesQuery.refetch()
            }}
          />
        ) : f.itemsQuery.isLoading || f.categoriesQuery.isLoading ? (
          <div className='space-y-6'>
            {[...Array(3)].map((_, i) => (
              <div key={i} className='space-y-2'>
                <Skeleton className='h-6 w-40' />
                <Skeleton className='h-14' />
                <Skeleton className='h-14' />
              </div>
            ))}
          </div>
        ) : f.items.length === 0 && !f.query ? (
          // A new menu: the fastest way in is the menu the business already has
          <EmptyState
            icon={ScanLine}
            title={f.t('setUpMenuTitle')}
            description={f.scan.available ? f.t('setUpMenuBody') : undefined}
            action={
              <div className='flex flex-wrap justify-center gap-2'>
                {f.scan.available && (
                  <Button disabled={f.scan.isScanning} onClick={() => scanInputRef.current?.click()}>
                    {f.scan.isScanning ? <Spinner /> : <ScanLine />}
                    {f.scan.isScanning ? f.t('readingMenu') : f.t('scanMenuPages')}
                  </Button>
                )}
                <Button
                  variant='outline'
                  onClick={() => (f.categories.length > 0 ? f.newItem() : f.setCategoryDialog({ category: null }))}
                >
                  <Plus />
                  {f.scan.available ? f.t('orBuildByHand') : f.t('addItem')}
                </Button>
              </div>
            }
          />
        ) : f.sections.length === 0 ? (
          <EmptyState
            icon={Coffee}
            title={f.query ? f.t('noItemsFound') : f.t('noCategoriesYet')}
            action={
              f.query ? undefined : (
                <Button variant='outline' onClick={() => f.setCategoryDialog({ category: null })}>
                  <Tag />
                  {f.t('addCategory')}
                </Button>
              )
            }
          />
        ) : (
          <DndContext sensors={f.sensors} collisionDetection={closestCenter} onDragEnd={f.onCategoryDragEnd}>
            <SortableContext
              items={f.sections.map((s) => (s.category ? `cat-${s.category.id}` : 'orphans'))}
              strategy={verticalListSortingStrategy}
            >
              <div className='flex flex-col gap-6'>
                {f.sections.map((section) => {
                  const category = section.category
                  const categoryId = category != null ? toNumber(category.id) : undefined
                  return (
                    <Sortable
                      key={categoryId ?? 'orphans'}
                      id={category ? `cat-${category.id}` : 'orphans'}
                      as='section'
                      disabled={f.dragDisabled || !category}
                      className='rounded-md'
                    >
                      {(activator, grip) => (
                        <>
                          <div className='flex items-center gap-1 border-b pb-2'>
                            {category && !f.dragDisabled && (
                              <Grip activator={activator} grip={grip} label={f.t('dragToReorder')} />
                            )}
                            <h2 className='text-sm font-semibold'>
                              {category ? f.localized(category.name) : f.t('uncategorized')}
                            </h2>
                            <span className='text-muted-foreground ms-1 text-sm tabular-nums'>
                              {section.items.length}
                            </span>
                            {category && (
                              <div className='ms-auto flex items-center gap-1'>
                                <Button variant='ghost' size='sm' onClick={() => f.newItem(categoryId)}>
                                  <Plus />
                                  {f.t('addItem')}
                                </Button>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant='ghost' size='icon' className='size-9' aria-label={f.t('actions')}>
                                      <MoreHorizontal className='h-4 w-4' />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align='end'>
                                    <DropdownMenuItem onClick={() => f.setCategoryDialog({ category })}>
                                      <Pencil className='h-4 w-4' />
                                      {f.t('editCategory')}
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      variant='destructive'
                                      disabled={section.items.length > 0}
                                      onClick={() => f.setDeleteCategory(category)}
                                    >
                                      <Trash2 className='h-4 w-4' />
                                      {f.t('deleteCategory')}
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            )}
                          </div>

                          {section.items.length === 0 ? (
                            <p className='text-muted-foreground py-4 text-sm'>{f.t('emptyCategory')}</p>
                          ) : f.photos ? (
                            <div className='mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4'>
                              {section.items.map((item) => (
                                <MenuCard
                                  key={toNumber(item.id)}
                                  item={item}
                                  onOpen={() => f.openItem(item)}
                                  onAvailable={(checked) => f.setAvailable(item, checked)}
                                />
                              ))}
                            </div>
                          ) : (
                            <DndContext
                              sensors={f.sensors}
                              collisionDetection={closestCenter}
                              onDragEnd={(event) => f.onItemDragEnd(section, event)}
                            >
                              <SortableContext
                                items={section.items.map((i) => `item-${i.id}`)}
                                strategy={verticalListSortingStrategy}
                              >
                                <ul className='divide-y'>
                                  {section.items.map((item) => (
                                    <MenuRow
                                      key={toNumber(item.id)}
                                      item={item}
                                      stockRule={f.stockRules.get(toNumber(item.id))}
                                      draggable={!!category && !f.dragDisabled}
                                      onOpen={() => f.openItem(item)}
                                      onAvailable={(checked) => f.setAvailable(item, checked)}
                                    />
                                  ))}
                                </ul>
                              </SortableContext>
                            </DndContext>
                          )}
                        </>
                      )}
                    </Sortable>
                  )
                })}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </MenuPage>

      <MenuSheets f={f} />
    </>
  )
}
