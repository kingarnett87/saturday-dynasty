const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  HttpsError,
} = require("firebase-functions/v2/https");

const {
  resolveUserTier,
  getInviteAccessForUser,
  isLeagueOwner,
  assertInvitePermission,
} = require("./inviteAuthorization");

const eliteLeague = {
  ownerId: "owner-uid",
  owner: "Owner@Example.com",
};

const eliteUserByOwnerPlan = {
  ownerPlan: "Elite",
  ownerStatus: "Approved",
};

const eliteUserBySubscriptionTier = {
  subscriptionTier: "elite",
  subscriptionStatus: "active",
};

const eliteUserByCapitalizedTier = {
  subscriptionTier: "Elite",
};

const proUser = {
  ownerPlan: "Pro",
};

test(
  "resolveUserTier uses ownerPlan Elite",
  () => {
    assert.equal(
      resolveUserTier(
        eliteUserByOwnerPlan
      ),
      "elite"
    );
  }
);

test(
  "resolveUserTier uses subscriptionTier elite",
  () => {
    assert.equal(
      resolveUserTier(
        eliteUserBySubscriptionTier
      ),
      "elite"
    );
  }
);

test(
  "resolveUserTier normalizes capitalized subscriptionTier",
  () => {
    assert.equal(
      resolveUserTier(
        eliteUserByCapitalizedTier
      ),
      "elite"
    );
  }
);

test(
  "ownerPlan and subscriptionTier resolve to the same tier",
  () => {
    assert.equal(
      resolveUserTier(
        eliteUserByOwnerPlan
      ),
      resolveUserTier(
        eliteUserBySubscriptionTier
      )
    );
  }
);

test(
  "getInviteAccessForUser grants SMS for ownerPlan Elite",
  () => {
    const access =
      getInviteAccessForUser(
        eliteUserByOwnerPlan
      );

    assert.equal(
      access.tier,
      "elite"
    );
    assert.equal(
      access.canSendTextInvites,
      true
    );
    assert.equal(
      access.canSendEmailInvites,
      true
    );
  }
);

test(
  "getInviteAccessForUser grants SMS for subscriptionTier Elite capitalization",
  () => {
    const access =
      getInviteAccessForUser(
        eliteUserByCapitalizedTier
      );

    assert.equal(
      access.tier,
      "elite"
    );
    assert.equal(
      access.canSendTextInvites,
      true
    );
  }
);

test(
  "getInviteAccessForUser denies SMS for Pro tier",
  () => {
    const access =
      getInviteAccessForUser(
        proUser
      );

    assert.equal(
      access.tier,
      "pro"
    );
    assert.equal(
      access.canSendTextInvites,
      false
    );
    assert.equal(
      access.canSendEmailInvites,
      true
    );
  }
);

test(
  "isLeagueOwner matches ownerId",
  () => {
    assert.equal(
      isLeagueOwner({
        league: eliteLeague,
        userId: "owner-uid",
        userEmail:
          "someone@example.com",
      }),
      true
    );
  }
);

test(
  "isLeagueOwner matches owner email case-insensitively",
  () => {
    assert.equal(
      isLeagueOwner({
        league: eliteLeague,
        userId: "other-uid",
        userEmail:
          "owner@example.com",
      }),
      true
    );
  }
);

test(
  "assertInvitePermission allows Elite SMS owner",
  () => {
    const access =
      assertInvitePermission({
        userData:
          eliteUserByOwnerPlan,
        league: eliteLeague,
        userId: "owner-uid",
        userEmail:
          "owner@example.com",
        channel: "sms",
      });

    assert.equal(
      access.tier,
      "elite"
    );
    assert.equal(
      access.canSendTextInvites,
      true
    );
  }
);

test(
  "assertInvitePermission allows Elite email owner via subscriptionTier",
  () => {
    const access =
      assertInvitePermission({
        userData:
          eliteUserBySubscriptionTier,
        league: eliteLeague,
        userId: "owner-uid",
        userEmail:
          "owner@example.com",
        channel: "email",
      });

    assert.equal(
      access.canSendEmailInvites,
      true
    );
  }
);

test(
  "assertInvitePermission rejects non-owner",
  () => {
    assert.throws(
      () =>
        assertInvitePermission({
          userData:
            eliteUserByOwnerPlan,
          league: eliteLeague,
          userId: "other-uid",
          userEmail:
            "other@example.com",
          channel: "sms",
        }),
      (error) => {
        assert.ok(
          error instanceof
            HttpsError
        );
        assert.equal(
          error.code,
          "permission-denied"
        );
        assert.match(
          error.message,
          /league owner/i
        );
        return true;
      }
    );
  }
);

test(
  "assertInvitePermission rejects Pro user for SMS",
  () => {
    assert.throws(
      () =>
        assertInvitePermission({
          userData: proUser,
          league: eliteLeague,
          userId: "owner-uid",
          userEmail:
            "owner@example.com",
          channel: "sms",
        }),
      (error) => {
        assert.ok(
          error instanceof
            HttpsError
        );
        assert.equal(
          error.code,
          "permission-denied"
        );
        assert.match(
          error.message,
          /elite/i
        );
        return true;
      }
    );
  }
);

test(
  "assertInvitePermission rejects Pro user for SMS even with capitalized subscriptionTier pro",
  () => {
    assert.throws(
      () =>
        assertInvitePermission({
          userData: {
            subscriptionTier:
              "Pro",
          },
          league: eliteLeague,
          userId: "owner-uid",
          userEmail:
            "owner@example.com",
          channel: "sms",
        }),
      (error) => {
        assert.equal(
          error.code,
          "permission-denied"
        );
        return true;
      }
    );
  }
);
