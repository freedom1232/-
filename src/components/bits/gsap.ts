// gsap 插件注册集中在这里：motion.ts 与 bits 组件共用同一份已注册实例，
// 不引入 @gsap/react（原 React Bits 示例里的 useGSAP 依赖），生命周期用 useLayoutEffect + gsap.context 管理。
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText as GSAPSplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, GSAPSplitText);

export { gsap, ScrollTrigger, GSAPSplitText };
