class BaseAgent:
    name="agent"
    def run(self,state): raise NotImplementedError
    def safe_run(self,state):
        try: return self.run(state)
        except Exception as e:
            state.warnings.append(f"{self.name} failed: {e}")
            return state
