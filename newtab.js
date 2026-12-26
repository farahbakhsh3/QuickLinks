"use strict";

const dashboardController = new QuickLinksDashboardController();
const application = new QuickLinksApplication({
  initialize: () => dashboardController.initialize(),
  onError: (error) => dashboardController.reportError(error),
  destroy: () => dashboardController.destroy(),
});

application.start();
