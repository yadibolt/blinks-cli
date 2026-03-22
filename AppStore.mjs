class AppStore {
  baseUrl = null;
  notFoundUrl = null;
  requestLimit = null;
  followRedirects = false;
  hitLimit = null;
  exportPath = null;

  setBaseUrl(baseUrl) {
    this.baseUrl = baseUrl;
  }

  setNotFoundUrl(notFoundUrl) {
    this.notFoundUrl = notFoundUrl;
  }

  setRequestLimit(requestLimit) {
    this.requestLimit = requestLimit;
  }

  setFollowRedirects(followRedirects) {
    this.followRedirects = followRedirects;
  }

  setHitLimit(hitLimit) {
    this.hitLimit = hitLimit;
  }

  setExportPath(path) {
    this.exportPath = path;
  }
}

export default AppStore;
