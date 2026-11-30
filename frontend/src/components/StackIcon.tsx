import { stackIconSrc } from '../data/stackIcons'

type StackIconProps = {
  name: string
}

export function StackIcon({ name }: StackIconProps) {
  return <img className="stack-icon" src={stackIconSrc(name)} alt="" width={16} height={16} />
}
