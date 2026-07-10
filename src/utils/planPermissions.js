export const OWNER_PLANS = {
    NONE: "None",
    BASIC: "Basic",
    PREMIUM: "Premium",
    PRO: "Pro",
    ELITE: "Elite",
  };
  
  export function getPlanLimits(plan) {
    switch (plan) {
      case "Basic":
        return {
          maxLeagues: 5,
          maxMembers: 20,
        };
  
      case "Premium":
        return {
          maxLeagues: 10,
          maxMembers: 50,
        };
  
      case "Pro":
        return {
          maxLeagues: 15,
          maxMembers: 100,
        };
  
      case "Elite":
        return {
          maxLeagues: 25,
          maxMembers: 999999,
        };
  
      default:
        return {
          maxLeagues: 0,
          maxMembers: 0,
        };
    }
  }
  
  export function canCreateLeague(user) {
    return (
      user?.ownerStatus === "Approved" ||
      user?.email === "kingarnett87@gmail.com"
    );
  }
  
  export function canCreatePublicLeague(user) {
    return (
      user?.ownerPlan === "Elite" ||
      user?.email === "kingarnett87@gmail.com"
    );
  }
  
  export function canSendEmailInvite(user) {
    return (
      ["Premium", "Pro", "Elite"].includes(
        user?.ownerPlan
      ) ||
      user?.email === "kingarnett87@gmail.com"
    );
  }
  
  export function canSendTextInvite(user) {
    return (
      ["Pro", "Elite"].includes(
        user?.ownerPlan
      ) ||
      user?.email === "kingarnett87@gmail.com"
    );
  }