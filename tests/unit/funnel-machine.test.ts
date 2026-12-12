import { describe, expect, it } from "vitest";
import { advance, back, codeSent, initialState, restore, showHours, showPhone, type FunnelState } from "@/lib/funnel/machine";
import type { Answers } from "@/lib/funnel/types";

const ALL: Answers = {
  training_goals: ["weight_loss"],
  gender: "male",
  age_group: "60_69",
  height_cm: 170,
  weight_kg: 78,
  desired_feeling: "healthy_habit",
  memory_forgetfulness: "often",
  functionality_level: "fully_independent",
  daily_challenges: ["stairs"],
  sedentary_lifestyle: "yes",
  training_frequency_choice: "none",
  training_barriers: ["no_time"],
  pain_areas: ["knees"],
  training_time_of_day: "17:15",
};

const at = (step: FunnelState["step"], history: FunnelState["step"][], answers: Answers = ALL): FunnelState => ({
  ...initialState(),
  step,
  history,
  answers,
});

describe("funnel machine", () => {
  it("starts on the gender question with nothing behind it", () => {
    expect(initialState()).toMatchObject({ step: "gender", history: [], answers: {} });
  });

  it("entering the gender question (the first question) clears the back history", () => {
    const next = advance(at("welcome2", ["frequency"], {}));
    expect(next.step).toBe("gender");
    expect(next.history).toEqual([]);
  });

  it("pushes the step it leaves and goes from memory to the training preference", () => {
    const next = advance(at("memoryForgetfulness", ["gender"], { memory_forgetfulness: "often" }));
    expect(next.step).toBe("levelPreview");
    expect(next.history).toEqual(["gender", "memoryForgetfulness"]);
  });

  it("uses the answers it is given, not the stale ones on the state", () => {
    const next = advance(at("levelPreview", [], {}), { functionality_level: "chair_only" });
    expect(next.step).toBe("dailyChallenges");
    expect(next.answers).toEqual({ functionality_level: "chair_only" });
  });

  it("drops the draft when it moves", () => {
    const next = advance({ ...at("frequency", []), draft: { training_frequency_choice: "none" } });
    expect(next.draft).toEqual({});
  });

  it("does not keep the loader in history, and enters time on the segment screen", () => {
    const echo = advance(at("bodyAreas", ["frequency"]));
    expect(echo.step).toBe("painEcho");
    const loader = advance(echo);
    expect(loader.step).toBe("planBuilding");
    const time = advance(loader);
    expect(time.step).toBe("time");
    expect(time.history).toEqual(["frequency", "bodyAreas", "painEcho"]);
    // Nothing preselected, even with a saved time (owner, 2026-11-14).
    expect(time.time).toEqual({ sub: "A", segment: null });
  });

  it("back from the time segment screen goes to bodyAreas, never the loader", () => {
    const prev = back({ ...at("time", ["frequency", "bodyAreas", "planBuilding"]), time: { sub: "A", segment: null } });
    expect(prev.step).toBe("bodyAreas");
    expect(prev.history).toEqual(["frequency"]);
  });

  it("back from the hour screen returns to the segment screen on the same step", () => {
    const hours = showHours(at("time", ["bodyAreas"]), "morning");
    expect(hours.time).toEqual({ sub: "B", segment: "morning" });
    const prev = back(hours);
    expect(prev.step).toBe("time");
    expect(prev.time).toEqual({ sub: "A", segment: null });
    expect(prev.history).toEqual(["bodyAreas"]);
  });

  it("back into time lands on the hour screen of the saved time", () => {
    const prev = back(at("register", ["bodyAreas", "time"]));
    expect(prev.step).toBe("time");
    expect(prev.time).toEqual({ sub: "B", segment: "afternoon" });
  });

  it("back with no history stays put", () => {
    const state = at("gender", []);
    expect(back(state)).toBe(state);
  });

  it("does nothing past the last step", () => {
    const state = at("payment", []);
    expect(advance(state).step).toBe("payment");
  });

  it("restores the saved step with the route behind it", () => {
    const state = restore("frequency", ALL);
    expect(state.step).toBe("frequency");
    expect(state.history.at(-1)).toBe("sedentaryLifestyle");
    expect(state.answers).toBe(ALL);
  });

  it("restores time on its segment screen", () => {
    expect(restore("time", ALL).time).toEqual({ sub: "A", segment: null });
  });

  describe("register and otp", () => {
    const WITH_TIME = ["bodyAreas", "time"] as FunnelState["step"][];

    it("arrives on register's name screen", () => {
      const next = advance({ ...at("time", ["bodyAreas"]), register: { sub: "phone", phone: "0501234567" } });
      expect(next.step).toBe("register");
      expect(next.register).toEqual({ sub: "name", phone: "0501234567" });
    });

    it("name -> phone stays on register, and back returns to the name", () => {
      const phone = showPhone(at("register", WITH_TIME));
      expect(phone.step).toBe("register");
      expect(phone.register.sub).toBe("phone");
      expect(phone.history).toEqual(WITH_TIME);
      const prev = back(phone);
      expect(prev.step).toBe("register");
      expect(prev.register.sub).toBe("name");
      expect(prev.history).toEqual(WITH_TIME);
    });

    it("a sent code moves to otp with the number kept", () => {
      const otp = codeSent(showPhone(at("register", WITH_TIME)), "050-1234567");
      expect(otp.step).toBe("otp");
      expect(otp.history).toEqual([...WITH_TIME, "register"]);
      expect(otp.register.phone).toBe("050-1234567");
    });

    it("back from otp is 'edit number': the phone screen with the number filled in", () => {
      const prev = back(codeSent(showPhone(at("register", WITH_TIME)), "0501234567"));
      expect(prev.step).toBe("register");
      expect(prev.register).toEqual({ sub: "phone", phone: "0501234567" });
      expect(prev.history).toEqual(WITH_TIME);
    });

    it("back from the name screen goes to time", () => {
      expect(back(at("register", WITH_TIME)).step).toBe("time");
    });

    it("a resumed otp starts over on the name screen without a number", () => {
      const state = restore("otp", { ...ALL, full_name: "רחל" });
      expect(state.step).toBe("register");
      expect(state.register).toEqual({ sub: "name", phone: "" });
    });
  });
});
