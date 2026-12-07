import bilico from './assets/bilico.svg'
import motrice from './assets/motrice.svg'
import furgone from './assets/furgone.svg'
import aereo from './assets/aereo.svg'

function Background() {
  return (
    <div className="background">
      <img src={bilico} className="art art-bilico" alt="" />
      <img src={motrice} className="art art-motrice" alt="" />
      <img src={furgone} className="art art-furgone" alt="" />
      <img src={aereo} className="art art-aereo" alt="" />
    </div>
  )
}

export default Background
