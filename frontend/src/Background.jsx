import bilico from './assets/bilico.svg'
import motrice from './assets/motrice.svg'
import furgone from './assets/furgone.svg'

function Background() {
  return (
    <div className="background">
      <img src={bilico} className="art art-bilico" alt="" />
      <img src={motrice} className="art art-motrice" alt="" />
      <img src={furgone} className="art art-furgone" alt="" />
    </div>
  )
}

export default Background
