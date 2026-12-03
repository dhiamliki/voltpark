package tn.voltpark.admin.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.net.http.HttpClient;
import java.time.Duration;

/** Client REST de session-service, avec des delais explicites : une panne ne bloque pas la console. */
@Configuration
public class SessionServiceClientConfig {

    @Bean
    public RestClient sessionServiceRestClient(RestClient.Builder builder,
                                               @Value("${voltpark.session-service.url}") String baseUrl,
                                               @Value("${voltpark.session-service.connect-timeout-ms}") int connectTimeoutMs,
                                               @Value("${voltpark.session-service.read-timeout-ms}") int readTimeoutMs) {
        // client HTTP du JDK : contrairement a HttpURLConnection, il accepte la methode PATCH
        HttpClient httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofMillis(connectTimeoutMs))
                .build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofMillis(readTimeoutMs));
        return builder.baseUrl(baseUrl).requestFactory(requestFactory).build();
    }
}
