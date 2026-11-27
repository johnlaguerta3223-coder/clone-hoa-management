import { MODULES, type WorkspaceModule } from "@/lib/workspace"

export function PageHeading({ module }: { module: WorkspaceModule }) {
  const config = MODULES[module]
  return (
    <div className="border-l-3 border-primary pl-4">
      {/* <p className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
        {config.group}
      </p> */}
      <h1 className="text-lg uppercase text-shadow-accent font-bold tracking-tight">{config.title}</h1>
      <p className="text-xs text-muted-foreground">{config.description}</p>
    </div>
  )
}
