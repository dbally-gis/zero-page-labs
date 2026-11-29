// Public invitations carry a target only, never another player's browser ledger.
export const RULES='practical-v1';
export function validTarget(value){return Number.isInteger(value)&&value>=0&&value<=300;}
export function readChallenge(search){
 const params=new URLSearchParams(search),values=params.getAll('challenge');
 if(values.length!==1||params.getAll('rules').length!==1||params.get('rules')!==RULES||!/^(0|[1-9][0-9]{0,2})$/.test(values[0]))return null;
 const target=Number(values[0]);return validTarget(target)?target:null;
}
export function challengeURL(target){if(!validTarget(target))throw new Error('Invalid challenge target');return `https://zeropagelabs.com/tournament/?challenge=${target}&rules=${RULES}#tournament-mode`;}
export function challengeMessage(target,score){
 if(score>target)return `Challenge beaten! ${score-target} points above the shared score.`;
 if(score===target)return target===300?'A perfect match! You matched the 300-point challenge.':'Challenge matched. Ride again to beat it!';
 return `${target-score} points short of the challenge. Ride again!`;
}
