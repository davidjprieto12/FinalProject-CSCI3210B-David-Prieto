from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .serializers import AccountSerializer, ChangePasswordSerializer, RegisterSerializer


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]  # new visitors have no token yet
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "register"


class ThrottledLoginView(TokenObtainPairView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"


class MeView(generics.RetrieveUpdateAPIView):
    # GET returns the logged-in user; PATCH edits their username and display name

    serializer_class = AccountSerializer
    http_method_names = ["get", "patch", "head", "options"]  # no PUT

    def get_object(self):
        return self.request.user  # no id in the URL, so nobody can target another account


class ChangePasswordView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password"  # limits guessing of the current password

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)  # a failure becomes a 400 with field errors
        request.user.set_password(serializer.validated_data["new_password"])  # hashes it
        request.user.save(update_fields=["password"])
        return Response(status=status.HTTP_204_NO_CONTENT)