import { IonButton } from '@ionic/react'
import { FAMILY_CIRCLE_ID, type PeopleTab } from '../../domain/circles'
import { circleSettingsPath } from '../../navigation/paths'
import { FRIENDS_COPY } from './copy'
import './friends.css'

export function NobodyInTab({ tab }: { tab: PeopleTab }) {
  if (tab === 'family') {
    return (
      <div className="friends-empty">
        <p>{FRIENDS_COPY.noFamilyYet}</p>
        <IonButton className="ion-activatable-instant" routerLink={circleSettingsPath(FAMILY_CIRCLE_ID)}>{FRIENDS_COPY.pickFamily}</IonButton>
      </div>
    )
  }

  return <p className="friends-empty">{FRIENDS_COPY.emptyOrbit[tab]}</p>
}
