import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { CirclePause, UserRound } from 'lucide-react'
import { LayoutGroup } from 'motion/react'
import { type PlaceViewModel } from '@ninja/api/spaces'
import { useLocalized, useT } from '@/lib/i18n'
import type { TranslationKey } from '@/lib/i18n'
import { useAfterTickBeat } from '@/lib/tick-beat'
import { useScrollLock } from '@/lib/use-scroll-lock'
import { cn } from '@/lib/utils'
import { Recede } from '@/components/motion/recede'
import { useRecede } from '@/components/motion/use-recede'
import { Notice } from '@/components/ninja/page/notice'
import { NinjaPage, Rise, RiseItem } from '@/components/ninja/page/page'
import { SectionLabel } from '@/components/ninja/page/parts'
import { SignInSheet } from '@/features/auth/public'
import { PLACE_STATION, PLACE_TABLE } from '../places'
import type { PlacesPage } from '../use-places-page'
import { BranchDial } from './branch-dial'
import { UseMyLocation } from './branch-switcher'
import { NotifyBanner } from './notify-banner'
import { PlaceCard } from './place-card'
import { PlaceCardSkeleton } from './place-card-parts'
import { type PlacesStyle, usePlacesStyle } from './places-style'
import { Reservation } from './reservation'
import { ScanFooter } from './scan-footer'
import { StayBanner } from './stay-banner'
import { YourRoomCard } from './your-room-card'

/**
 * Ninja's places tab: the places to book, always. Where the customer is now (a running clock, a
 * scanned table) is the dock's row and its sheet; a running clock is also a slim card over the
 * places, a tap away from the same sheet. Orders keep their own tab.
 */
export function PlacesScreen(page: PlacesPage) {
  const t = useT()
  const look = usePlacesStyle()
  if (!page.visible) return null
  // Until the stays answer, cards of nothing: whether the room's card sits over the places is not known yet
  if (page.settling) {
    return (
      <NinjaPage title={t('rooms')}>
        <PlaceSkeletons look={look} count={look === 'cards' ? 2 : 4} />
      </NinjaPage>
    )
  }
  return (
    <LayoutGroup>
      <PlacesList page={page} look={look} />
    </LayoutGroup>
  )
}

/** How each layout spaces its places: big cards apart, rows close, tiles two a row */
const LIST_CLASS: Record<PlacesStyle, string> = {
  cards: 'flex flex-col gap-4',
  list: 'flex flex-col gap-2',
  grid: 'grid grid-cols-2 gap-3',
}

const KIND_HEADINGS: Record<number, TranslationKey> = {
  [PLACE_TABLE]: 'ninjaPlacesTables',
  [PLACE_STATION]: 'ninjaPlacesStations',
}

/**
 * The places by kind, in the order each kind first appears, for the list and
 * the grid: where a branch has rooms and tables both, a heading over each lets
 * the eye skip to its own. One kind, or the big cards, is one group with no heading.
 */
function groupByKind(
  places: PlaceViewModel[],
  look: PlacesStyle
): { heading?: TranslationKey; places: PlaceViewModel[] }[] {
  const kinds = [...new Set(places.map((p) => Number(p.kind)))]
  if (look === 'cards' || kinds.length < 2) return [{ places }]
  return kinds.map((kind) => ({
    heading: KIND_HEADINGS[kind] ?? 'ninjaPlacesRooms',
    places: places.filter((p) => Number(p.kind) === kind),
  }))
}

/**
 * The list's places flat on the page like the app's other lists, a hairline between them: many to a screen,
 * read down like a list, where a card each made a stack of boxes. The cards and the grid's tiles stand on their own
 */
function PanelOf({ look, children }: { look: PlacesStyle; children: ReactNode }) {
  if (look !== 'list') return <>{children}</>
  return <div className='divide-border/60 flex flex-col divide-y'>{children}</div>
}

function PlaceSkeletons({ look, count }: { look: PlacesStyle; count: number }) {
  return (
    <div className={LIST_CLASS[look]}>
      <PanelOf look={look}>
        {Array.from({ length: count }, (_, i) => (
          <PlaceCardSkeleton key={i} look={look} />
        ))}
      </PanelOf>
    </div>
  )
}

/** How long after a reservation opens its card's booking form closes, ms: the card is out of sight by then */
const FORM_CLOSES_MS = 900

/** The bookable places of the branch — the rooms and stations with a
 *  clock, and any table the owner opened to reservations — as big cards,
 *  one open at a time with the booking under it. Once one is held its card
 *  opens into the reservation (Reservation): one hold is all anyone gets. */
function PlacesList({ page, look }: { page: PlacesPage; look: PlacesStyle }) {
  const t = useT()
  const localized = useLocalized()
  const { stay, mine, hold, signedIn, isLoading, multi, viewed, shown, freeCount, hasPlaces, reservationsEnabled } =
    page

  const [openId, setOpenId] = useState<number | null>(null)
  // The reservation shown: the hold, held still while a tick (booking's or
  // cancelling's) has its beat. While it is open everything but its own
  // place's card steps back and the page stays put under it
  const opened = useAfterTickBeat(hold)
  const held = opened != null
  const heldId = opened ? String(opened.placeId) : null
  const titleShown = useRecede(held)
  useScrollLock(held)
  // The card it opened out of closes its booking form once it is out of sight
  useEffect(() => {
    if (!held) return
    const timer = window.setTimeout(() => setOpenId(null), FORM_CLOSES_MS)
    return () => window.clearTimeout(timer)
  }, [held])
  const [signInOpen, setSignInOpen] = useState(false)
  const closeHold = useCallback(() => setOpenId(null), [])

  const handleToggle = (place: PlaceViewModel, placeBranchId: number) => {
    if (openId === Number(place.id)) return setOpenId(null)
    void page.book(
      placeBranchId,
      () => setOpenId(Number(place.id)),
      () => setSignInOpen(true)
    )
  }

  return (
    <NinjaPage
      title={t('rooms')}
      fade={titleShown}
      // In a room the heading says where; otherwise how many places are free
      subtitle={
        stay
          ? t('ninjaYoureIn', { name: localized(stay.placeName) })
          : !hold && !isLoading && hasPlaces && reservationsEnabled
            ? t('bookFreeNow', { count: freeCount })
            : undefined
      }
    >
      <div inert={opened ? true : undefined} aria-hidden={opened ? true : undefined}>
        <Rise className='flex flex-col gap-4'>
          {/* In a room whose card is not on this list (another branch's): the slim card stands in for it */}
          {stay && !mine && (
            <RiseItem>
              <Recede gone={held}>
                <StayBanner stay={stay} />
              </Recede>
            </RiseItem>
          )}

          {/* Booking across branches: the dial, nearest first once the customer's position is known */}
          {multi && !isLoading && (
            <RiseItem>
              <Recede gone={held}>
                <div className='flex flex-col gap-2'>
                  <BranchDial
                    branches={page.branches}
                    selectedId={viewed ? Number(viewed.branch.id) : null}
                    onSelect={page.view}
                    panelId='branch-places'
                  />
                  {/* Under the dial, while the position is unknown, the way to give it (the distances and the
                      order come with it); the way to a branch is on its own chip once it is chosen */}
                  {page.anyPoint && !page.location.here && (
                    <UseMyLocation location={page.location} className='self-start' />
                  )}
                </div>
              </Recede>
            </RiseItem>
          )}

          {!reservationsEnabled && (
            <RiseItem>
              <Recede gone={held}>
                <Notice tone='paused' icon={CirclePause} title={t('reservationsPausedTitle')} />
              </Recede>
            </RiseItem>
          )}

          {/* A guest can look but not book: one quiet line with the way to an account, the places first */}
          {!signedIn && reservationsEnabled && (
            <RiseItem>
              <Recede gone={held}>
                <button
                  type='button'
                  onClick={() => setSignInOpen(true)}
                  className='text-primary text-note inline-flex min-h-11 items-center gap-2 font-semibold'
                >
                  <UserRound className='size-4' />
                  {t('bookSignInLine')}
                </button>
              </Recede>
            </RiseItem>
          )}

          {page.allBusy && !hold && signedIn && (
            <RiseItem>
              <Recede gone={held}>
                <NotifyBanner />
              </Recede>
            </RiseItem>
          )}

          {isLoading ? (
            <RiseItem>
              <PlaceSkeletons look={look} count={look === 'cards' ? 3 : 6} />
            </RiseItem>
          ) : (
            <div id='branch-places' role={multi ? 'tabpanel' : undefined} className='flex flex-col gap-4'>
              {/* In a room, that room first as the hero, the others after it under their label and quieter:
                  while the clock runs another place cannot be booked, so they are there to read */}
              {stay && mine && (
                <RiseItem>
                  <YourRoomCard stay={stay} place={mine} />
                </RiseItem>
              )}
              {stay && mine && page.hasPlaces && (
                <RiseItem>
                  <SectionLabel>{t('ninjaOtherPlaces')}</SectionLabel>
                </RiseItem>
              )}
              {shown.map((branchGroup) => {
                const groupBranchId = Number(branchGroup.branch.id)
                const canReserve = page.canReserveAt(branchGroup)
                const others = branchGroup.places.filter((p) => p !== mine)
                // The dial above names the branch, how many are free and how far: its places follow straight on
                return (
                  <div key={String(branchGroup.branch.id)} className='flex flex-col gap-4'>
                    {groupByKind(others, look).map((group) => (
                      <div
                        key={group.heading ?? 'all'}
                        className={cn(LIST_CLASS[look], group.heading && 'mt-2 first:mt-0')}
                      >
                        {group.heading && (
                          <RiseItem className={cn(look === 'grid' && 'col-span-2', stay && mine && 'opacity-60')}>
                            <Recede gone={held}>
                              <SectionLabel>{t(group.heading)}</SectionLabel>
                            </Recede>
                          </RiseItem>
                        )}
                        <PanelOf look={look}>
                          {group.places.map((place) => (
                            <RiseItem
                              key={String(place.id)}
                              className={cn(
                                stay && mine && 'opacity-60',
                                // An open tile takes the row, so the booking under it has the width to breathe
                                look === 'grid' && openId === Number(place.id) && 'col-span-2'
                              )}
                            >
                              <Recede gone={held && String(place.id) !== heldId}>
                                <PlaceCard
                                  place={place}
                                  look={look}
                                  canReserve={canReserve}
                                  open={openId === Number(place.id)}
                                  onToggle={(p) => handleToggle(p, groupBranchId)}
                                  // Booked, the form stays until the hold opens the card into the reservation
                                  onDone={(outcome) => outcome === 'failed' && closeHold()}
                                  handedOver={String(place.id) === heldId}
                                />
                              </Recede>
                            </RiseItem>
                          ))}
                        </PanelOf>
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          )}

          {/* Telling someone already at a table to scan a table is noise */}
          {!page.atTable && (
            <RiseItem>
              <Recede gone={held}>
                <ScanFooter />
              </Recede>
            </RiseItem>
          )}
        </Rise>
      </div>

      <Reservation hold={opened} />
      {page.profileGateDialog}
      <SignInSheet
        open={signInOpen}
        onOpenChange={setSignInOpen}
        title={t('bookSignInTitle')}
        description={t('bookSignInBody')}
      />
    </NinjaPage>
  )
}
