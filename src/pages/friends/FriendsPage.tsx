import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonRouter,
} from '@ionic/react'
import { useMeetups } from '../../data/hooks'
import type { PeopleTab } from '../../domain/circles'
import { orbitPeople, peopleBySince } from '../../domain/orbit'
import { personSummary } from '../../domain/person'
import { mostOverdue } from '../../domain/rhythm'
import type { Meetup, Person } from '../../domain/types'
import { useToday } from '../../hooks/useToday'
import { allPeoplePath, personPath } from '../../navigation/paths'
import { FRIENDS_COPY } from './copy'
import { NobodyInTab } from './NobodyInTab'
import { NudgeCard } from './NudgeCard'
import { OrbitField } from './OrbitField'
import { useTabPeople } from './useTabPeople'
import './friends.css'

interface FriendsOrbitProps {
  tab: PeopleTab
  people: Person[]
  meetups: Meetup[]
  today: string
  onOpen: (personId: string) => void
  onOpenAll: () => void
}

function FriendsOrbit({ tab, people, meetups, today, onOpen, onOpenAll }: FriendsOrbitProps) {
  if (people.length === 0) {
    return <NobodyInTab tab={tab} />
  }

  if (peopleBySince(people, meetups, today).every(({ daysSince }) => daysSince === null)) {
    return <p className="friends-empty">{FRIENDS_COPY.emptyOrbit[tab]}</p>
  }

  const orbit = orbitPeople(people, meetups, today)
  const overdue = mostOverdue(people, meetups, today)

  return (
    <>
      <OrbitField orbit={orbit} overdueId={overdue?.person.id} onOpen={onOpen} onOpenAll={onOpenAll} />
      {overdue && (
        <NudgeCard
          person={overdue.person}
          daysSince={overdue.daysSince}
          lastMeetup={personSummary(overdue.person.id, meetups).history[0]}
          onOpen={onOpen}
        />
      )}
    </>
  )
}

export function FriendsPage({ tab }: { tab: PeopleTab }) {
  const today = useToday()
  const people = useTabPeople(tab)
  const meetups = useMeetups()
  const router = useIonRouter()
  const nobodyInTab = people !== undefined && people.length === 0

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{FRIENDS_COPY.orbitTitle}</IonTitle>
          {!nobodyInTab && (
            <IonButtons slot="end">
              <IonButton routerLink={allPeoplePath(tab)}>{FRIENDS_COPY.everyone}</IonButton>
            </IonButtons>
          )}
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">
              {FRIENDS_COPY.orbitTitle}
            </IonTitle>
          </IonToolbar>
        </IonHeader>
        <p className="friends-subtitle">{FRIENDS_COPY.orbitSubtitle}</p>
        {people && meetups && (
          <FriendsOrbit
            tab={tab}
            people={people}
            meetups={meetups}
            today={today}
            onOpen={(personId) => router.push(personPath(tab, personId))}
            onOpenAll={() => router.push(allPeoplePath(tab))}
          />
        )}
      </IonContent>
    </IonPage>
  )
}
