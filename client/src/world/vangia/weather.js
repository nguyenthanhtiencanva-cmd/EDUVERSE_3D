import { MathUtils } from 'three';

export const weather={cloud:0,rain:0,wet:0};
export function forecast(mode,seconds) {
  if(mode==='clear')return 0;
  if(mode==='cloud')return .62;
  if(mode==='rain')return 1;
  // Gần ba phút một chu kỳ, để đủ thời gian đi bộ từ bến đến sảnh.
  const t=seconds%165;
  return MathUtils.smoothstep(t,30,79)*(1-MathUtils.smoothstep(t,108,152));
}
export function stepWeather(state,mode,seconds,delta){
  const amount=forecast(mode,seconds);
  state.cloud=MathUtils.damp(state.cloud,amount,1.1,delta);
  state.rain=MathUtils.smoothstep(state.cloud,.65,.995);
  state.wet=MathUtils.damp(state.wet,state.rain,state.rain>state.wet ? .46 : .067,delta);
}
