from django.utils.cache import add_never_cache_headers


class NoStoreApiMiddleware:
    """Private, per-user API data should never be stored by browsers or proxies."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if request.path.startswith("/api/"):
            add_never_cache_headers(response)
        return response